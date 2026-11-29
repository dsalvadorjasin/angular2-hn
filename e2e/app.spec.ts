import { expect, test } from '@playwright/test';
import fixtures from './hn-fixtures.json';
import { mockHn } from './mock-hn';

const feeds = { news: 'Logo', newest: 'new', show: 'show', ask: 'ask', jobs: 'jobs' } as const;

test.beforeEach(async ({ page }) => {
    await mockHn(page);
});

test('redirects to news and displays the Hacker News header without browser errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
        if (message.type() === 'error' && message.text() !== 'Permissions policy violation: unload is not allowed in this document.') {
            errors.push(message.text());
        }
    });
    await page.goto('/');
    await expect(page).toHaveURL(/\/news\/1$/);
    await expect(page).toHaveTitle('Angular 2 HN');
    await expect(page.getByRole('link', { name: 'Logo' })).toBeVisible();
    await expect(page.locator('ol .title').first()).toHaveText(fixtures['/news?page=1'][0].title);
    expect(errors).toEqual([]);
});

for (const [feed, label] of Object.entries(feeds)) {
    test(`${feed}: header navigation and both pagination directions`, async ({ page }) => {
        await page.goto(feed === 'news' ? '/newest/1' : '/news/1');
        await page.getByRole('link', { name: label, exact: true }).click();
        await expect(page).toHaveURL(new RegExp(`/${feed}/1$`));
        const titles = page.locator('ol .title');
        const firstPage = fixtures[`/${feed}?page=1` as keyof typeof fixtures] as { title: string }[];
        const secondPage = fixtures[`/${feed}?page=2` as keyof typeof fixtures] as { title: string }[];
        await expect(titles).toHaveText(firstPage.map(story => story.title));
        await expect(page.locator('ol')).toHaveAttribute('start', '1');
        await expect(page.getByRole('link', { name: '‹ Prev' })).toHaveCount(0);
        if (feed === 'jobs') await expect(page.getByText('These are jobs at startups', { exact: false })).toBeVisible();
        await page.getByRole('link', { name: 'More ›' }).click();
        await expect(page).toHaveURL(new RegExp(`/${feed}/2$`));
        await expect(titles).toHaveText(secondPage.map(story => story.title));
        await expect(page.locator('ol')).toHaveAttribute('start', '31');
        await page.getByRole('link', { name: '‹ Prev' }).click();
        await expect(page).toHaveURL(new RegExp(`/${feed}/1$`));
        await expect(titles).toHaveText(firstPage.map(story => story.title));
    });
}

test('renders and collapses the nested item comments and follows a comment author to their profile', async ({ page }) => {
    await page.goto('/item/1');
    const item = fixtures['/item/1'];
    await expect(page.getByRole('link', { name: item.title, exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: `${item.comments_count} comments` })).toBeVisible();
    const comments = page.locator('.comment-list > li');
    await expect(comments).toHaveCount(item.comments.length);
    const root = comments.first();
    const nested = root.locator('.subtree .subtree .comment-text').first();
    await expect(nested).toHaveText(/sure/i);
    await root.getByText('[-]', { exact: true }).first().click();
    await expect(nested).toBeHidden();
    await root.getByText('[+]', { exact: true }).click();
    await expect(nested).toBeVisible();
    await root.getByRole('link', { name: 'pg', exact: true }).first().click();
    await expect(page).toHaveURL(/\/user\/pg$/);
    const user = fixtures['/user/pg'];
    await expect(page.locator('.profile .name')).toHaveText(user.id);
    await expect(page.locator('.profile .right')).toHaveText(`${user.karma} ★`);
    await expect(page.getByText(`Created ${user.created}`)).toBeVisible();
    await expect(page.locator('.other-details')).toHaveText(user.about);
});

test('applies all themes and persists theme, font, spacing and new-tab settings', async ({ page }) => {
    await page.goto('/news/1');
    await page.getByAltText('Settings').click();
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    for (const [label, theme] of [['Night', 'night'], ['Default', 'default'], ['Black (AMOLED)', 'amoledblack']]) {
        await page.getByRole('radio', { name: label, exact: true }).check();
        await expect(page.locator(`.${theme} > .wrapper`)).toBeVisible();
    }
    const fontSize = page.getByLabel('Font size:');
    await fontSize.fill('20');
    await fontSize.press('End');
    const spacing = page.getByLabel('List spacing:');
    await spacing.fill('5');
    await spacing.press('End');
    await page.getByRole('checkbox').check();
    await page.locator('.popup .close').click();
    const title = page.locator('ol .title').first();
    const assertPreferences = async () => {
        await expect(title).toHaveCSS('font-size', '20px');
        await expect(page.locator('ol .post').first().locator('[style*="margin-bottom"]')).toHaveCSS('margin-bottom', '5px');
        await expect(title).toHaveAttribute('target', '_blank');
        await expect(title).toHaveAttribute('rel', 'noopener');
    };
    await assertPreferences();
    await page.reload();
    await expect(page.locator('.amoledblack > .wrapper')).toBeVisible();
    await assertPreferences();
});
