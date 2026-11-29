import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { env } from 'node:process';
import { URL } from 'node:url';
import { chromium, expect } from '@playwright/test';

const baseURL = env.BASE_URL || 'http://127.0.0.1:4173';
const fixtures = JSON.parse(await readFile(new URL('./hn-fixtures.json', import.meta.url), 'utf8'));
const browser = await chromium.launch();

try {
    const context = await browser.newContext({ baseURL });
    const fetchesFromWorker = new Set();
    let online = true;
    await context.route('https://www.google-analytics.com/**', route => route.fulfill({ body: '' }));
    await context.route(/^https:\/\/(?:node-hnapi\.herokuapp\.com|api\.hnpwa\.com)\//, async route => {
        if (!online) return route.abort('internetdisconnected');
        const { hostname, pathname, search } = new URL(route.request().url());
        if (route.request().serviceWorker()) fetchesFromWorker.add(hostname + pathname + search);
        const data = hostname === 'api.hnpwa.com'
            ? fixtures['/user/pg']
            : pathname === '/user/pg' ? undefined : fixtures[pathname + search];
        await route.fulfill({ status: data ? 200 : 404, json: data ?? {}, headers: { 'access-control-allow-origin': '*' } });
    });

    const page = await context.newPage();
    const manifest = await context.request.get('/manifest.webmanifest');
    assert.equal(manifest.ok(), true);
    const { display, id, start_url } = await manifest.json();
    assert.equal(display, 'standalone');
    const start = new URL(start_url, manifest.url());
    assert.equal(new URL(id ?? start, start).href, new URL('/?utm_source=web_app_manifest', baseURL).href);
    await page.goto('/news/1');
    await page.waitForFunction(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/sw.js'));
    await page.reload();
    await expect(page.locator('ol .title').first()).toHaveText(fixtures['/news?page=1'][0].title);
    await page.goto('/item/1');
    await expect(page.locator('.comment-list > li')).toHaveCount(fixtures['/item/1'].comments.length);
    await page.goto('/user/pg');
    await expect(page.locator('.profile .name')).toHaveText('pg');
    assert(fetchesFromWorker.has('api.hnpwa.com/v0/user/pg.json'));
    await page.waitForFunction(async () => {
        const cache = await caches.open('hacker-news-api');
        const keys = (await cache.keys()).map(request => request.url);
        return ['https://node-hnapi.herokuapp.com/news?page=1', 'https://node-hnapi.herokuapp.com/item/1',
            'https://api.hnpwa.com/v0/user/pg.json'].every(url => keys.includes(url));
    });

    online = false;
    await context.setOffline(true);
    await page.goto('/news/1');
    await expect(page.locator('ol .title').first()).toHaveText(fixtures['/news?page=1'][0].title);
    await page.goto('/item/1');
    await expect(page.locator('.comment-list > li')).toHaveCount(fixtures['/item/1'].comments.length);
    await page.goto('/user/pg');
    await expect(page.locator('.profile .name')).toHaveText('pg');
    await page.goto('/ask/1');
    await expect(page.getByRole('alert')).toContainText('Could not load ask stories.');
    await context.close();
    console.log('Production PWA: manifest, worker control, cached feed/discussion/profile and uncached offline error verified.');

    for (const persistentFailure of [false, true]) {
        const chunkContext = await browser.newContext({ baseURL, serviceWorkers: 'block' });
        await chunkContext.route('https://www.google-analytics.com/**', route => route.fulfill({ body: '' }));
        await chunkContext.route('https://node-hnapi.herokuapp.com/item/1', route => route.fulfill({
            json: fixtures['/item/1'], headers: { 'access-control-allow-origin': '*' },
        }));
        let chunkAttempts = 0;
        await chunkContext.route('**/assets/item-details-*.js', route => {
            chunkAttempts++;
            return persistentFailure || chunkAttempts === 1 ? route.abort() : route.continue();
        });
        const chunkPage = await chunkContext.newPage();
        await chunkPage.goto('/item/1', { waitUntil: 'commit' });
        if (persistentFailure) {
            await expect(chunkPage.getByRole('alert')).toContainText('Could not display this page.');
            await expect(chunkPage.getByRole('button', { name: 'Reload page' })).toBeVisible();
        } else {
            await expect(chunkPage.locator('.comment-list > li')).toHaveCount(fixtures['/item/1'].comments.length);
        }
        assert.equal(chunkAttempts, 2);
        await chunkContext.close();
    }
    console.log('Lazy routes: one reload recovers a transient chunk failure; a persistent one shows a reload button.');

    const legacyContext = await browser.newContext({ baseURL });
    const legacyPage = await legacyContext.newPage();
    await legacyPage.route('**/legacy-worker-check', route => route.fulfill({ contentType: 'text/html', body: '<title>Legacy worker check</title>' }));
    await legacyPage.goto('/legacy-worker-check');
    await legacyPage.evaluate(async () => {
        await caches.open('ngsw:/:old:assets');
        await caches.open('ngsw:/other-app/:unrelated:assets');
        await navigator.serviceWorker.register('/ngsw-worker.js');
    });
    await legacyPage.waitForFunction(async () => {
        const keys = await caches.keys();
        return !await navigator.serviceWorker.getRegistration() && !keys.includes('ngsw:/:old:assets') &&
            keys.includes('ngsw:/other-app/:unrelated:assets');
    });
    console.log('Legacy Angular service worker: registration retired, only its scoped cache removed.');
} finally {
    await browser.close();
}
