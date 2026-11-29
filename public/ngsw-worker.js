/* global self, caches, URL */
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        const prefix = `ngsw:${new URL(self.registration.scope).pathname}:`;
        await Promise.all(keys.filter(key => key.startsWith(prefix)).map(key => caches.delete(key)));
        await self.clients.claim();
        // Reloading from a tab preserves its current history entry; WindowClient.url can be stale.
        await self.registration.unregister();
    })());
});
