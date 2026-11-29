import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { env } from 'node:process';
import { URL } from 'node:url';
import { chromium, expect } from '@playwright/test';
import { checkChunkUpgrade } from './chunk-upgrade-check.mjs';
import { checkLegacyWorkerUpgrade } from './legacy-worker-check.mjs';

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
    assert.equal(start_url, './?utm_source=web_app_manifest');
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
        let blockChunk = persistentFailure;
        await chunkContext.route('**/assets/item-details-*.js', route => {
            chunkAttempts++;
            return blockChunk || chunkAttempts === 1 ? route.abort() : route.continue();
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
        if (persistentFailure) {
            await chunkContext.route('https://node-hnapi.herokuapp.com/item/2', route => route.fulfill({
                json: { ...fixtures['/item/1'], id: 2 }, headers: { 'access-control-allow-origin': '*' },
            }));
            await chunkPage.goto('/item/2', { waitUntil: 'commit' });
            const retry = chunkPage.getByRole('button', { name: 'Reload page' });
            await expect.poll(() => chunkAttempts).toBe(4);
            await expect(retry).toBeVisible();

            blockChunk = false;
            await retry.click();
            await expect(chunkPage.locator('.comment-list > li')).toHaveCount(fixtures['/item/1'].comments.length);
            assert.equal(chunkAttempts, 5);
            assert.deepEqual(await chunkPage.evaluate(() => [
                sessionStorage.getItem('hn:chunk-reload:/item/1'),
                sessionStorage.getItem('hn:chunk-reload:/item/2'),
            ]), ['true', null]);
        }
        await chunkContext.close();
    }
    console.log('Lazy routes: one retry per path, a reload button on persistent failure, and the marker cleared after success.');

    await checkChunkUpgrade(browser, baseURL, fixtures);
    console.log('Workbox deployment: an old chunk returning either 404 or rewritten index.html (200) triggered one reload into the new build.');

    await checkLegacyWorkerUpgrade(browser, baseURL, fixtures);
    console.log('Legacy Angular service worker: the same tab reloaded its Angular item URL into React under Workbox control; only scoped caches were removed.');
} finally {
    await browser.close();
}
