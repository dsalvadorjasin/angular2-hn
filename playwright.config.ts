import { defineConfig } from '@playwright/test';

const baseURL = process.env.BASE_URL ?? 'http://localhost:4173';

export default defineConfig({
    testDir: './e2e',
    use: { baseURL, serviceWorkers: 'block', colorScheme: 'light' },
    webServer: process.env.BASE_URL
        ? undefined
        : { command: 'npm run build && npm run preview', url: baseURL, reuseExistingServer: !process.env.CI },
});
