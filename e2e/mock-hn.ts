import type { Page } from '@playwright/test';
import fixtures from './hn-fixtures.json';

export async function mockHn(page: Page) {
    await page.route('https://www.google-analytics.com/**', route => route.fulfill({ body: '' }));
    await page.route('https://node-hnapi.herokuapp.com/**', route => {
        const url = new URL(route.request().url());
        const key = (url.pathname + url.search) as keyof typeof fixtures;
        if (!Object.hasOwn(fixtures, key)) {
            return route.fulfill({ status: 404, json: { error: 'No fixture for ' + key } });
        }
        return route.fulfill({ json: fixtures[key], headers: { 'access-control-allow-origin': '*' } });
    });
}
