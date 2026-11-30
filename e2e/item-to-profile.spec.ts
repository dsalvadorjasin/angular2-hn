import { expect, test } from '@playwright/test';
import news from './fixtures/news-1.json';

test('opens an author profile from item details without a route error', async ({ page }) => {
    const story = news[0];
    const author = { id: story.user, karma: 123, created: '3 years ago', about: 'Fixture profile' };
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('https://www.google-analytics.com/analytics.js', (route) =>
        route.fulfill({ contentType: 'text/javascript', body: '' }),
    );
    await page.route(`https://node-hnapi.herokuapp.com/item/${story.id}`, (route) =>
        route.fulfill({ json: { ...story, comments: [] } }),
    );
    await page.route(`https://node-hnapi.herokuapp.com/user/${author.id}`, (route) =>
        route.fulfill({ json: author }),
    );

    await page.goto(`/item/${story.id}`);
    await page.getByRole('link', { name: author.id, exact: true }).click();
    await expect(page).toHaveURL(`/user/${author.id}`);
    await expect(page.getByText('This page could not be opened.', { exact: true })).toHaveCount(0);
    await expect(page.getByText(author.about, { exact: true })).toBeVisible();
    expect(errors).toEqual([]);
});
