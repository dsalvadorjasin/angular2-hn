import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute, type PrecacheEntry } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { CacheFirst } from 'workbox-strategies';

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: PrecacheEntry[] };
const assetCache = 'hn-static-assets';

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html'), {
    denylist: [/\/[^/?]+\.[^/?]+(?:\?|$)/, /\/[^/?]*__/],
}));
registerRoute(({ sameOrigin, url }) => sameOrigin && (
    url.pathname.startsWith('/assets/') || /\.(?:eot|svg|cur|jpg|png|webp|gif|otf|ttf|woff2?|ani)$/.test(url.pathname)
), new CacheFirst({ cacheName: assetCache }));

self.addEventListener('install', (event) => {
    event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        if (await caches.has(assetCache)) {
            const cache = await caches.open(assetCache);
            const entries = await cache.keys();
            await Promise.allSettled(entries.map((request) => cache.add(new Request(request, { cache: 'reload' }))));
        }
        await self.clients.claim();
    })());
});
