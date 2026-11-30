import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: './pwa',
    timeout: 60_000,
    use: { browserName: 'chromium', serviceWorkers: 'allow', colorScheme: 'light' },
});
