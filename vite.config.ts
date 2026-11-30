import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
    plugins: [
        react(),
        VitePWA({
            strategies: 'injectManifest',
            srcDir: 'src',
            filename: 'sw.ts',
            injectRegister: false,
            manifest: false,
            injectManifest: {
                dontCacheBustURLsMatching: /^assets\/[^/]+-[\w-]{8}\.(js|css)$/,
                globPatterns: [
                    'index.html', 'manifest.json', 'assets/**/*',
                    '*.{ico,eot,svg,cur,jpg,png,webp,gif,otf,ttf,woff,woff2,ani}',
                ],
            },
        }),
    ],
    css: { preprocessorOptions: { scss: { silenceDeprecations: ['import', 'slash-div', 'global-builtin', 'color-functions'] } } },
});
