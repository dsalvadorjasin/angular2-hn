import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { URL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { expect } from '@playwright/test';

const legacyHtml = '<!doctype html><title>Legacy Angular shell</title><app-root>Legacy Angular shell</app-root>' +
    "<script>navigator.serviceWorker.register('/ngsw-worker.js');</script>";
const legacyManifest = {
    configVersion: 1,
    timestamp: 1,
    index: '/index.html',
    assetGroups: [{ name: 'app', installMode: 'prefetch', updateMode: 'prefetch', urls: ['/index.html'], patterns: [] }],
    dataGroups: [],
    hashTable: { '/index.html': createHash('sha1').update(legacyHtml).digest('hex') },
    navigationUrls: [{ positive: true, regex: '^/.*$' }],
};

export async function checkLegacyWorkerUpgrade(browser, productionUrl, news) {
    const originalWorker = gunzipSync(await readFile(new URL('./fixtures/angular9/ngsw-worker.js.gz', import.meta.url)));
    let reactDeployed = false;
    const server = createServer(async (request, response) => {
        const path = new URL(request.url, 'http://127.0.0.1').pathname;
        if (!reactDeployed) {
            if (path === '/ngsw-worker.js') {
                response.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-cache' }).end(originalWorker);
            } else if (path === '/ngsw.json') {
                response.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(legacyManifest));
            } else {
                response.writeHead(200, { 'content-type': 'text/html' }).end(legacyHtml);
            }
            return;
        }
        try {
            const asset = await fetch(new URL(request.url, productionUrl));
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
            await context.route('https://node-hnapi.herokuapp.com/news?page=1', route => route.fulfill({
                json: news, headers: { 'access-control-allow-origin': '*' },
            }));
            const page = await context.newPage();
            await page.goto('/news/1');
            await page.waitForFunction(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/ngsw-worker.js'));
            const legacyNavigation = await page.reload();
            assert(legacyNavigation.fromServiceWorker());
            await expect(page.locator('app-root')).toHaveText('Legacy Angular shell');
            await page.evaluate(async () => { await caches.open('ngsw:/other-app/:unrelated:assets'); });
            await page.waitForFunction(async () => (await caches.keys()).some(key => key.startsWith('ngsw:/:') && key.endsWith(':app:cache')));

            reactDeployed = true;
            // Trigger the update check the browser ordinarily schedules on navigation.
            await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update(); });
            await page.waitForFunction(async () => {
                const keys = await caches.keys();
                return !await navigator.serviceWorker.getRegistration() && !keys.some(key => key.startsWith('ngsw:/:')) &&
                    keys.includes('ngsw:/other-app/:unrelated:assets');
            });

            await page.reload();
            await page.waitForFunction(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/sw.js'));
            await expect(page.locator('#root ol .title').first()).toHaveText(news[0].title);
            assert.equal(new URL(page.url()).origin, baseURL);
        } finally {
            await context.close();
        }
    } finally {
        await new Promise(resolve => server.close(resolve));
    }
}
