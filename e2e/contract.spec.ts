import type { Locator, Page } from '@playwright/test';
import { expect, feeds, item, test, user } from './contract-fixtures';

const [news] = feeds;
const firstStory = (page: Page) => page.getByRole('link', { name: news.first[0].title, exact: true });

for (const { name, first, second } of feeds) {
    test(`${name} renders and paginates in both directions`, async ({ page }) => {
        const rows = page.getByRole('listitem');
        const prev = page.getByRole('link', { name: /Prev/ });
        const more = page.getByRole('link', { name: /More/ });
        await page.goto(`/${name}/1`);
        await expect(rows).toHaveCount(first.length);
        await expect(rows.first().getByRole('link', { name: first[0].title, exact: true })).toBeVisible();
        await expect(prev).toHaveCount(0);
        if (name === 'jobs') await expect(page.getByText(/These are jobs at startups/)).toBeVisible();

        await more.click();
        await expect(page).toHaveURL(`/${name}/2`);
        await expect(rows).toHaveCount(second.length);
        await expect(rows.first().getByRole('link', { name: second[0].title, exact: true })).toBeVisible();
        if (second.length < 30) await expect(more).toHaveCount(0);

        await prev.click();
        await expect(page).toHaveURL(`/${name}/1`);
        await expect(rows.first().getByRole('link', { name: first[0].title, exact: true })).toBeVisible();
    });
}

test('home redirects and header/footer navigation works', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL('/news/1');
    await expect(firstStory(page)).toBeVisible();
    const header = page.getByRole('banner');
    for (const [label, feed] of [['new', 'newest'], ['show', 'show'], ['ask', 'ask'], ['jobs', 'jobs']]) {
        await header.getByRole('link', { name: label, exact: true }).click();
        await expect(page).toHaveURL(`/${feed}/1`);
    }
    await header.getByRole('link', { name: 'Logo' }).click();
    await expect(page).toHaveURL('/news/1');
    await expect(page.getByRole('link', { name: 'GitHub', exact: true })).toHaveAttribute(
        'href', 'https://github.com/hdjirdeh/angular2-hn',
    );
});

test('item details render nested comments and can collapse a subtree', async ({ page }) => {
    await page.goto(`/item/${item.id}`);
    await expect(page.getByRole('link', { name: item.title, exact: true })).toBeVisible();
    const parent = page.getByRole('listitem').filter({ has: page.getByRole('link', { name: 'BrandonM', exact: true }) });
    const reply = parent.getByText(/many people want something plug and play/);
    await expect(reply).toBeVisible();
    await expect(parent.getByRole('link', { name: 'dhouston', exact: true }).first()).toHaveAttribute('href', '/user/dhouston');
    await parent.getByText('[-]', { exact: true }).first().click();
    await expect(reply).toBeHidden();
    await parent.getByText('[+]', { exact: true }).click();
    await expect(reply).toBeVisible();
});

test('user profile displays name, karma, age and about', async ({ page }) => {
    await page.goto(`/user/${user.id}`);
    await expect(page.getByText(user.id, { exact: true })).toBeVisible();
    await expect(page.getByText(`${user.karma} ★`, { exact: true })).toBeVisible();
    await expect(page.getByText(`Created ${user.created}`, { exact: true })).toBeVisible();
    await expect(page.getByText(user.about, { exact: true })).toBeVisible();
});

test('empty feed has no stories or next page', async ({ page }) => {
    await page.goto('/news/3');
    await expect(page.getByRole('link', { name: /Prev/ })).toBeVisible();
    await expect(page.getByRole('listitem')).toHaveCount(0);
    await expect(page.getByRole('link', { name: /More/ })).toHaveCount(0);
});

for (const [route, message] of [
    ['/news/4', 'Could not load news stories.'],
    ['/item/0', 'Could not load item comments.'],
    ['/user/unavailable', 'Could not load user unavailable.'],
]) {
    test(`${route} shows a user-visible request error`, async ({ page }) => {
        await page.goto(route);
        await expect(page.getByText(message, { exact: true })).toBeVisible();
    });
}

async function openSettings(page: Page) {
    await page.getByAltText('Settings', { exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
}

async function changeNumber(input: Locator, value: string) {
    await input.fill('');
    await input.pressSequentially(value);
    await expect(input).toHaveValue(value);
}

test('theme choices apply and the selected theme survives reload', async ({ page }) => {
    await page.goto('/');
    await openSettings(page);
    await expect(page.locator('.default').getByRole('banner')).toBeVisible();
    await page.getByRole('radio', { name: 'Night' }).check();
    await expect(page.locator('.night').getByRole('banner')).toBeVisible();
    await page.getByRole('radio', { name: 'Default' }).check();
    await expect(page.locator('.default').getByRole('banner')).toBeVisible();
    await page.getByRole('radio', { name: 'Black (AMOLED)' }).check();
    await expect(page.locator('.amoledblack').getByRole('banner')).toBeVisible();
    await page.reload();
    await expect(page.locator('.amoledblack').getByRole('banner')).toBeVisible();
    await openSettings(page);
    await expect(page.getByRole('radio', { name: 'Black (AMOLED)' })).toBeChecked();
});

test('new-tab setting applies to external links and survives reload', async ({ page }) => {
    await page.goto('/');
    await expect(firstStory(page)).toBeVisible();
    await expect(firstStory(page)).not.toHaveAttribute('target', '_blank');
    await openSettings(page);
    await page.getByRole('checkbox').check();
    await expect(firstStory(page)).toHaveAttribute('target', '_blank');
    await expect(firstStory(page)).toHaveAttribute('rel', 'noopener');
    await page.reload();
    await expect(firstStory(page)).toHaveAttribute('target', '_blank');
    await openSettings(page);
    await expect(page.getByRole('checkbox')).toBeChecked();
});

test('story font size applies and survives reload', async ({ page }) => {
    await page.goto('/');
    await expect(firstStory(page)).toHaveCSS('font-size', '16px');
    await openSettings(page);
    await changeNumber(page.getByRole('spinbutton', { name: 'Font size:' }), '22');
    await expect(firstStory(page)).toHaveCSS('font-size', '22px');
    await page.reload();
    await expect(firstStory(page)).toHaveCSS('font-size', '22px');
    await openSettings(page);
    await expect(page.getByRole('spinbutton', { name: 'Font size:' })).toHaveValue('22');
});

test('list spacing applies and survives reload', async ({ page }) => {
    await page.goto('/');
    const rows = page.getByRole('listitem');
    const rowSpacing = async () => {
        const first = await rows.nth(0).boundingBox();
        const second = await rows.nth(1).boundingBox();
        if (!first || !second) throw new Error('Expected two visible stories');
        return second.y - first.y;
    };
    await expect(rows).toHaveCount(news.first.length);
    const defaultSpacing = await rowSpacing();
    await openSettings(page);
    await changeNumber(page.getByRole('spinbutton', { name: 'List spacing:' }), '24');
    await expect.poll(rowSpacing).toBeCloseTo(defaultSpacing + 24);
    await page.reload();
    await expect(rows).toHaveCount(news.first.length);
    await expect.poll(rowSpacing).toBeCloseTo(defaultSpacing + 24);
    await openSettings(page);
    await expect(page.getByRole('spinbutton', { name: 'List spacing:' })).toHaveValue('24');
});

test.describe('mobile', () => {
    test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });

    test('renders the feed and navigates to the mobile profile', async ({ page }) => {
        await page.goto('/');
        await expect(firstStory(page)).toBeVisible();
        const commentCount = news.first[0].comments_count;
        await expect(page.getByRole('listitem').first().getByRole('link', { name: new RegExp(`${commentCount} comments`) })).toBeVisible();
        await page.getByRole('banner').getByRole('link', { name: 'ask', exact: true }).click();
        await expect(page).toHaveURL('/ask/1');
        await page.goto(`/user/${user.id}`);
        await expect(page.getByText(`Profile: ${user.id}`, { exact: true })).toBeVisible();
        await openSettings(page);
    });
});
