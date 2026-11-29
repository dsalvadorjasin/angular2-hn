import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: './e2e',
    use: {
        baseURL: process.env.BASE_URL || 'http://127.0.0.1:4200',
        colorScheme: 'light',
        viewport: { width: 1280, height: 900 },
        serviceWorkers: 'block',
        trace: 'retain-on-failure',
    },
});
