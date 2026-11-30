import { expect, test } from './contract-fixtures';

for (const [label, body] of [
    ['an API error', '{"error":"Item not found"}'],
    ['a null payload', 'null'],
] as const) {
    test(`shows an item load error when a successful response contains ${label}`, { tag: '@react-only' }, async ({ page }) => {
        await page.route('https://node-hnapi.herokuapp.com/item/42', (route) =>
            route.fulfill({ status: 200, contentType: 'application/json', body }),
        );

        await page.goto('/item/42');
        await expect(page.getByText('Could not load item comments.', { exact: true })).toBeVisible();
        await expect(page.locator('a[href="/item/undefined"]')).toHaveCount(0);
    });
}
