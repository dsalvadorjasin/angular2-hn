import { expect, test } from '@playwright/test';
import fixtures from './hn-fixtures.json';

test('renders inline poll results without refetching them and fetches referenced options', async ({ page }) => {
    const requests: string[] = [];
    const poll = {
        ...fixtures['/item/1'],
        id: 700,
        type: 'poll',
        poll: [{ content: 'Inline result', points: 3 }, 902],
    };
    await page.route('https://www.google-analytics.com/**', route => route.fulfill({ body: '' }));
    await page.route('https://node-hnapi.herokuapp.com/item/**', route => {
        const path = new URL(route.request().url()).pathname;
        requests.push(path);
        const json = path === '/item/700' ? poll : path === '/item/902' ? { content: 'Referenced result', points: 1 } : null;
        return route.fulfill({ status: json ? 200 : 404, json: json ?? {}, headers: { 'access-control-allow-origin': '*' } });
    });

    await page.goto('/item/700');
    await expect(page.locator('.pollContent')).toHaveText(['Inline result3 points', 'Referenced result1 points']);
    await expect(page.locator('.pollBar').first()).toHaveAttribute('style', 'width: 75%;');
    await expect(page.locator('.pollBar').last()).toHaveAttribute('style', 'width: 25%;');
    expect(requests).toEqual(['/item/700', '/item/902']);
});
