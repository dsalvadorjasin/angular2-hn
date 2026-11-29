import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { expect } from '@playwright/test';
import { build, preview } from 'vite';

const itemModule = fileURLToPath(new URL('../src/app/item-details/item-details.tsx', import.meta.url));
const itemChunk = /\/assets\/item-details-[^/]+\.js$/;

export async function checkChunkUpgrade(browser, productionUrl, fixtures) {
    const outDir = await mkdtemp(join(tmpdir(), 'hn-pwa-update-'));
    let server;
    try {
        await build({
            build: { outDir },
            logLevel: 'error',
            plugins: [{
                name: 'mark-updated-discussion',
                enforce: 'pre',
                transform(code, id) {
                    if (id === itemModule) return code.replace('className="item-page"', 'className="item-page" data-build="updated"');
                },
            }],
        });
        const nextChunk = (await readdir(join(outDir, 'assets')))
            .map(name => `/assets/${name}`).find(path => itemChunk.test(path));
        assert(nextChunk);

        let deployed = false;
        let previousChunk;
        let missingStatus;
        server = await preview({
            build: { outDir },
            logLevel: 'error',
            preview: {
                host: '127.0.0.1',
                port: 0,
                proxy: {
                    '^/': {
                        target: productionUrl,
                        changeOrigin: true,
                        configure(proxy) {
                            proxy.on('proxyRes', response => { response.headers['cache-control'] = 'no-store'; });
                        },
                        bypass(request) {
                            if (deployed) {
                                const { pathname } = new URL(request.url, productionUrl);
                                if (pathname === previousChunk) return missingStatus === 200 ? '/index.html' : false;
                                return request.url;
                            }
                        },
                    },
                },
            },
        });
        const baseURL = `http://127.0.0.1:${server.httpServer.address().port}`;
        for (missingStatus of [404, 200]) {
            deployed = false;
            await checkDeployment(browser, baseURL, fixtures, nextChunk, missingStatus, chunk => {
                previousChunk = chunk;
                deployed = true;
            });
        }
    } finally {
        await server?.close();
        await rm(outDir, { recursive: true, force: true });
    }
}

async function checkDeployment(browser, baseURL, fixtures, nextChunk, missingStatus, deploy) {
    const context = await browser.newContext({ baseURL });
    try {
        const news = fixtures['/news?page=1'];
        const discussion = fixtures['/item/1'];
        await context.route('https://www.google-analytics.com/**', route => route.fulfill({ body: '' }));
        await context.route('https://node-hnapi.herokuapp.com/**', route => {
            const { pathname, search } = new URL(route.request().url());
            const data = pathname === '/news' ? [{ ...news[0], id: discussion.id }, ...news.slice(1)] : fixtures[pathname + search];
            return route.fulfill({ status: data ? 200 : 404, json: data ?? {}, headers: { 'access-control-allow-origin': '*' } });
        });

        const page = await context.newPage();
        await page.goto('/news/1');
        await expect(page.locator('ol .title').first()).toHaveText(news[0].title);
        await page.waitForFunction(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/sw.js'));
        const cachedURLs = await page.evaluate(async () => {
            const entries = await Promise.all((await caches.keys()).map(async key => (await caches.open(key)).keys()));
            return entries.flat().map(request => new URL(request.url).pathname);
        });
        const previousChunk = cachedURLs.find(path => itemChunk.test(path));
        assert(previousChunk);
        assert.notEqual(previousChunk, nextChunk);

        deploy(previousChunk);
        await page.evaluate(async () => {
            window.workerBeforeDeployment = navigator.serviceWorker.controller;
            await (await navigator.serviceWorker.getRegistration()).update();
        });
        await expect.poll(() => page.evaluate(async ([previous, next]) =>
            navigator.serviceWorker.controller !== window.workerBeforeDeployment &&
            navigator.serviceWorker.controller?.state === 'activated' &&
            !await caches.match(previous, { ignoreSearch: true }) &&
            Boolean(await caches.match(next, { ignoreSearch: true })), [previousChunk, nextChunk])).toBe(true);
        await expect(page).toHaveURL(new URL('/news/1', baseURL).href);

        const navigations = [];
        page.on('response', response => {
            if (response.request().isNavigationRequest()) navigations.push(response);
        });
        const missingChunk = page.waitForResponse(response => {
            const url = new URL(response.url());
            return url.origin === baseURL && url.pathname === previousChunk && !response.request().serviceWorker();
        });
        await page.locator('.subtext-laptop a[href="/item/1"]').first().click();
        const missing = await missingChunk;
        assert.equal(missing.status(), missingStatus, `Old chunk came from ${missing.fromServiceWorker() ? 'Workbox' : 'the server'}: ${missing.headers()['content-type']}`);
        if (missingStatus === 200) {
            assert.match(missing.headers()['content-type'], /^text\/html\b/);
        }
        await expect(page.locator('[data-build="updated"] .comment-list > li')).toHaveCount(discussion.comments.length);
        await expect(page).toHaveURL(new URL('/item/1', baseURL).href);
        assert.equal(navigations.length, 1);
        assert(navigations[0].fromServiceWorker());
        assert(await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/sw.js')));
    } finally {
        await context.close();
    }
}
