import { test as base, expect } from '@playwright/test';
import news1 from './fixtures/news-1.json';
import news2 from './fixtures/news-2.json';
import newest1 from './fixtures/newest-1.json';
import newest2 from './fixtures/newest-2.json';
import show1 from './fixtures/show-1.json';
import show2 from './fixtures/show-2.json';
import ask1 from './fixtures/ask-1.json';
import ask2 from './fixtures/ask-2.json';
import jobs1 from './fixtures/jobs-1.json';
import jobs2 from './fixtures/jobs-2.json';
import item from './fixtures/item-8863.json';
import user from './fixtures/user-pg.json';

const hnApi = 'https://node-hnapi.herokuapp.com';
const profileApi = 'https://api.hnpwa.com';
const analyticsScript = 'https://www.google-analytics.com/analytics.js';

export const feeds = [
    { name: 'news', first: news1, second: news2 },
    { name: 'newest', first: newest1, second: newest2 },
    { name: 'show', first: show1, second: show2 },
    { name: 'ask', first: ask1, second: ask2 },
    { name: 'jobs', first: jobs1, second: jobs2 },
];

const responses = new Map<string, object>();
for (const { name, first, second } of feeds) {
    responses.set(`${hnApi}/${name}?page=1`, first);
    responses.set(`${hnApi}/${name}?page=2`, second);
}
responses.set(`${hnApi}/item/${item.id}`, item);
responses.set(`${hnApi}/user/${user.id}`, user);
responses.set(`${profileApi}/v0/user/${user.id}.json`, user);
responses.set(`${hnApi}/news?page=3`, []);
const failedRequests = new Set([
    `${hnApi}/news?page=4`,
    `${hnApi}/item/0`,
    `${hnApi}/user/unavailable`,
    `${profileApi}/v0/user/unavailable.json`,
]);

export const test = base.extend<{ contractNetwork: void }>({
    contractNetwork: [async ({ page, baseURL }, use) => {
        const origin = new URL(baseURL!).origin;
        const unmatched: string[] = [];
        const pageErrors: string[] = [];
        page.on('pageerror', (error) => pageErrors.push(error.message));
        await page.route('**/*', (route) => {
            const url = route.request().url();
            if (new URL(url).origin === origin) return route.continue();
            if (url === analyticsScript) return route.fulfill({ contentType: 'text/javascript', body: '' });
            if (failedRequests.has(url)) return route.abort('failed');
            if (responses.has(url)) {
                return route.fulfill({ json: responses.get(url), headers: { 'access-control-allow-origin': '*' } });
            }
            unmatched.push(url);
            return route.abort('blockedbyclient');
        });
        await use();
        expect(unmatched, 'Unmatched external requests').toEqual([]);
        expect(pageErrors, 'Uncaught browser errors').toEqual([]);
    }, { auto: true }],
});

export { expect, item, user };
