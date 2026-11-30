import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import ask from '../e2e/fixtures/ask-1.json' with { type: 'json' };
import news from '../e2e/fixtures/news-1.json' with { type: 'json' };
import profile from '../e2e/fixtures/user-pg.json' with { type: 'json' };
import { startSite } from './site';

async function mockData(context: BrowserContext, origin: string) {
    const responses = new Map<string, object>([
        ['https://node-hnapi.herokuapp.com/news?page=1', news],
        ['https://node-hnapi.herokuapp.com/ask?page=1', ask],
        ['https://node-hnapi.herokuapp.com/user/pg', profile],
    ]);
    await context.route((url) => url.origin !== origin, (route) => {
        const url = route.request().url();
        if (url === 'https://www.google-analytics.com/analytics.js') {
            return route.fulfill({ contentType: 'text/javascript', body: '' });
        }
        if (!responses.has(url)) throw new Error(`Unexpected external request: ${url}`);
        return route.fulfill({ json: responses.get(url), headers: { 'access-control-allow-origin': '*' } });
    });
}

function controllerPath(page: Page) {
    return page.evaluate(() => {
        const controller = navigator.serviceWorker.controller;
        return controller && new URL(controller.scriptURL).pathname;
    });
}

test('retiring Angular upgrades the same tab at its current URL to Workbox', async ({ context, page }) => {
    const site = await startSite('angular');
    try {
        await mockData(context, site.origin);
        await page.goto(site.origin);
        await expect(page).toHaveTitle('Angular 2 HN');
        await expect.poll(() => controllerPath(page), { timeout: 35_000 }).toBe('/ngsw-worker.js');
        await expect(page.getByRole('link', { name: news[0].title, exact: true })).toBeVisible();
        await page.getByRole('link', { name: 'ask', exact: true }).click();
        await expect(page).toHaveURL(`${site.origin}/ask/1`);
        await expect(page.getByRole('link', { name: ask[0].title, exact: true })).toBeVisible();
        await page.evaluate(async () => {
            await caches.open('retain-other-cache');
            await caches.open('ngsw:migration-sentinel');
            sessionStorage.setItem('upgrade-tab', 'original');
        });
        expect(await page.evaluate(async () => (await caches.keys()).some((name) => name.startsWith('ngsw:')))).toBe(true);

        site.state.version = 'react';
        await page.evaluate(async () => {
            const registration = await navigator.serviceWorker.getRegistration();
            if (!registration) throw new Error('Angular worker registration missing before upgrade');
            await registration.update();
        });
        await expect.poll(() => page.evaluate(async () => {
            const names = await caches.keys();
            return {
                old: names.some((name) => name.startsWith('ngsw:')),
                other: names.includes('retain-other-cache'),
                registered: Boolean(await navigator.serviceWorker.getRegistration()),
            };
        }), { timeout: 20_000 }).toEqual({ old: false, other: true, registered: false });
        expect(site.state.workerRequests).toEqual(expect.arrayContaining(['angular', 'react']));
        await expect(page).toHaveURL(`${site.origin}/ask/1`);
        await expect(page).toHaveTitle('Angular 2 HN');

        await page.reload();
        await expect(page).toHaveTitle('Hacker News');
        await expect(page).toHaveURL(`${site.origin}/ask/1`);
        await expect(page.getByRole('link', { name: ask[0].title, exact: true })).toBeVisible();
        await expect.poll(() => controllerPath(page)).toBe('/sw.js');
        expect(await page.evaluate(() => sessionStorage.getItem('upgrade-tab'))).toBe('original');
        const manifest = await page.evaluate(async () => {
            const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
            return (await fetch(link!.href)).json();
        });
        expect(manifest.start_url).toBe('./?utm_source=web_app_manifest');
        expect(manifest).not.toHaveProperty('id');
    } finally {
        await site.close();
    }
});

test('Workbox precaches the shell, lazily caches static images, and serves offline navigation', async ({ context, page }) => {
    const site = await startSite('react');
    try {
        await mockData(context, site.origin);
        await page.goto(site.origin);
        await expect.poll(() => controllerPath(page)).toBe('/sw.js');
        const appCache = await page.evaluate(async () => {
            const name = (await caches.keys()).find((key) => key.startsWith('workbox-precache'));
            if (!name) throw new Error('Expected a Workbox precache');
            const cache = await caches.open(name);
            return (await cache.keys()).map((key) => new URL(key.url).pathname);
        });
        expect(appCache).toEqual(expect.arrayContaining(['/index.html', '/manifest.json', '/favicon.ico']));
        expect(appCache.some((path) => path.endsWith('.js'))).toBe(true);
        expect(appCache.some((path) => path.endsWith('.css'))).toBe(true);
        expect(appCache.some((path) => path.startsWith('/assets/icons/'))).toBe(false);
        const icon = '/assets/icons/android-chrome-512x512.png';
        const image = await readFile(new URL(`../dist${icon}`, import.meta.url));
        const worker = await readFile(new URL('../dist/sw.js', import.meta.url), 'utf8');
        expect(worker).toContain(icon.slice(1));
        expect(worker).toContain(createHash('md5').update(image).digest('hex'));
        expect(await page.evaluate(async (path) => !!(await caches.match(path)), icon)).toBe(false);
        expect(await page.evaluate(async (path) => (await fetch(path)).ok, icon)).toBe(true);
        await expect.poll(() => page.evaluate(async (path) => !!(await caches.match(path)), icon)).toBe(true);
        expect(await page.evaluate(async () => {
            const requests = await Promise.all((await caches.keys()).map(async (key) => (await caches.open(key)).keys()));
            return requests.flat().some((request) => new URL(request.url).origin !== location.origin);
        })).toBe(false);

        await context.setOffline(true);
        await page.goto(`${site.origin}/ask/1`);
        await expect(page).toHaveTitle('Hacker News');
        await expect(page.getByRole('banner')).toBeVisible();
    } finally {
        await site.close();
    }
});

test.describe('stale route chunks', () => {
    test.use({ serviceWorkers: 'block' });

    for (const status of [404, 200] as const) {
        test(`reloads once and gives a manual retry when the chunk returns ${status}`, async ({ context, page }) => {
            const site = await startSite('react');
            try {
                await mockData(context, site.origin);
                site.state.chunkFailure = status;
                const path = '/user/pg';
                const visits = () => site.state.documents.filter((route) => route === path).length;
                await page.goto(`${site.origin}${path}`, { waitUntil: 'commit' });
                const reload = page.getByRole('button', { name: 'Reload page' });
                await expect.poll(visits).toBe(2);
                await expect(reload).toBeVisible();
                await expect(page).toHaveURL(`${site.origin}${path}`);
                expect(visits()).toBe(2);

                site.state.chunkFailure = 0;
                await reload.click();
                await expect(page.getByText('Created ' + profile.created, { exact: true })).toBeVisible();
                expect(visits()).toBe(3);

                site.state.chunkFailure = status;
                await page.reload({ waitUntil: 'commit' });
                await expect.poll(visits).toBe(5);
                await expect(reload).toBeVisible();
            } finally {
                await site.close();
            }
        });
    }
});
