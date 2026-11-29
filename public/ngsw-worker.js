/* global self, caches, URL */
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        const prefix = `ngsw:${new URL(self.registration.scope).pathname}:`;
        await Promise.all(keys.filter(key => key.startsWith(prefix)).map(key => caches.delete(key)));
        await self.clients.claim();
        const clients = await self.clients.matchAll({ type: 'window' });
        await self.registration.unregister();
        await Promise.allSettled(clients.map(client => client.navigate(client.url)));
    })());
});
