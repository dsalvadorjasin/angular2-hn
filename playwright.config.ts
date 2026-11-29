import { defineConfig } from '@playwright/test';

const baseURL = process.env.BASE_URL || 'http://127.0.0.1:5173';

export default defineConfig({
    testDir: './e2e',
    webServer: process.env.BASE_URL ? undefined : { command: 'npm run dev', url: baseURL, reuseExistingServer: !process.env.CI },
    use: {
        baseURL,
        colorScheme: 'light',
        viewport: { width: 1280, height: 900 },
        serviceWorkers: 'block',
        trace: 'retain-on-failure',
    },
});
