import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
    plugins: [
        react(),
        VitePWA({
            registerType: 'autoUpdate',
            manifest: false,
            workbox: {
                globPatterns: ['**/*.{js,css,html,ico,png,svg,xml,webmanifest}'],
                globIgnores: ['**/ngsw-worker.js'],
                runtimeCaching: [
                    {
                        urlPattern: /^https:\/\/(?:node-hnapi\.herokuapp\.com|api\.hnpwa\.com)\//,
                        handler: 'NetworkFirst',
                        options: {
                            cacheName: 'hacker-news-api',
                            networkTimeoutSeconds: 5,
                            cacheableResponse: { statuses: [200] },
                            expiration: { maxEntries: 100, maxAgeSeconds: 604800 },
                        },
                    },
                ],
            },
        }),
    ],
});
