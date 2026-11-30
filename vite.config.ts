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
                globPatterns: ['index.html', 'favicon.ico', 'manifest.json', 'assets/*.{js,css}'],
                globIgnores: ['assets/icons/**', 'assets/images/**'],
            },
        }),
    ],
    css: { preprocessorOptions: { scss: { silenceDeprecations: ['import', 'slash-div', 'global-builtin', 'color-functions'] } } },
});
