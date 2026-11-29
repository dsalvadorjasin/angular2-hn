import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer, get } from 'node:http';
import { URL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { expect } from '@playwright/test';

const legacyContentTypes = {
    js: 'text/javascript',
    css: 'text/css',
    json: 'application/json',
    ico: 'image/x-icon',
    html: 'text/html',
    png: 'image/png',
    svg: 'image/svg+xml',
    xml: 'application/xml',
};

export async function checkLegacyWorkerUpgrade(browser, productionUrl, fixtures) {
    const originalWorker = gunzipSync(await readFile(new URL('./fixtures/angular9/ngsw-worker.js.gz', import.meta.url)));
    const legacyFiles = JSON.parse(gunzipSync(await readFile(new URL('./fixtures/angular9/app.json.gz', import.meta.url))));
    const { hashTable } = JSON.parse(Buffer.from(legacyFiles['/ngsw.json'], 'base64'));
    for (const [path, hash] of Object.entries(hashTable)) {
        assert(Object.hasOwn(legacyFiles, path), `Missing Angular fixture asset: ${path}`);
        assert.equal(createHash('sha1').update(legacyFiles[path], 'base64').digest('hex'), hash, `Angular fixture hash: ${path}`);
    }
    const previewOrigin = new URL(productionUrl).origin;
    let reactDeployed = false;
    const server = createServer(async (request, response) => {
        let target;
        try {
            target = new URL(request.url, previewOrigin);
        } catch {
            response.writeHead(400).end('Invalid request URL');
            return;
        }
        if (target.origin !== previewOrigin) {
            response.writeHead(400).end('Expected a preview-origin URL');
            return;
        }
        const path = target.pathname;
        if (!reactDeployed) {
            if (path === '/ngsw-worker.js') {
                response.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-cache' }).end(originalWorker);
            } else {
                const file = Object.hasOwn(legacyFiles, path) ? path : '/index.html';
                const type = legacyContentTypes[file.split('.').at(-1)];
                response.writeHead(200, { 'content-type': type }).end(Buffer.from(legacyFiles[file], 'base64'));
            }
            return;
        }
        try {
            const asset = await fetch(target, { redirect: 'manual' });
            const headers = Object.fromEntries(asset.headers);
            delete headers['content-length'];
            delete headers['content-encoding'];
            delete headers['transfer-encoding'];
            response.writeHead(asset.status, headers).end(new Uint8Array(await asset.arrayBuffer()));
        } catch {
            response.writeHead(502).end('React preview unavailable');
        }
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    try {
        const baseURL = `http://127.0.0.1:${server.address().port}`;
        const context = await browser.newContext({ baseURL });
        try {
            await context.route('https://www.google-analytics.com/**', route => route.fulfill({ body: '' }));
            const discussion = fixtures['/item/1'];
            await context.route('https://node-hnapi.herokuapp.com/**', route => {
                const { pathname, search } = new URL(route.request().url());
                const data = fixtures[pathname + search];
                return route.fulfill({
                    json: pathname === '/news' ? [{ ...data[0], id: discussion.id }] : data,
                    headers: { 'access-control-allow-origin': '*' },
                });
            });
            const page = await context.newPage();
            await page.goto('/news/1');
            await page.waitForFunction(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/ngsw-worker.js'));
            const legacyNavigation = await page.reload();
            assert(legacyNavigation.fromServiceWorker());
            const itemURL = new URL('/item/1', baseURL).href;
            await page.locator('app-root .subtext-laptop a[href="/item/1"]').first().click();
            await expect(page).toHaveURL(itemURL);
            await expect(page.locator('app-root .comment-list > li')).toHaveCount(discussion.comments.length);
            assert.equal(await page.evaluate(() => performance.getEntriesByType('navigation')[0].name), new URL('/news/1', baseURL).href);
            await page.evaluate(async () => { await caches.open('ngsw:/other-app/:unrelated:assets'); });
            assert(await page.evaluate(async () => (await caches.keys()).some(key => key.startsWith('ngsw:/:') && key.endsWith(':app:cache'))));

            reactDeployed = true;
            const status = await new Promise((resolve, reject) => {
                get({ host: '127.0.0.1', port: server.address().port, path: new URL('/news/1', baseURL).href }, response => {
                    response.resume();
                    resolve(response.statusCode);
                }).on('error', reject);
            });
            assert.equal(status, 400, 'The proxy must reject a request targeting a different origin');
            // Trigger the update check the browser ordinarily schedules on navigation.
            await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update(); });
            // Angular's idle update check can hold the old worker open for five seconds.
            await expect.poll(() => page.evaluate(async () =>
                !await navigator.serviceWorker.getRegistration() &&
                navigator.serviceWorker.controller?.state === 'activated'), { timeout: 20_000 }).toBe(true);
            await expect(page).toHaveURL(itemURL);
            await page.reload();
            await expect(page.locator('#root .comment-list > li')).toHaveCount(discussion.comments.length);
            await page.waitForFunction(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/sw.js'));
            await expect(page).toHaveURL(itemURL);
            const keys = await page.evaluate(() => caches.keys());
            assert(!keys.some(key => key.startsWith('ngsw:/:')));
            assert(keys.includes('ngsw:/other-app/:unrelated:assets'));
        } finally {
            await context.close();
        }
    } finally {
        await new Promise(resolve => server.close(resolve));
    }
}
