import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getUser } from '../src/app/shared/api.ts';

const user = { id: 'pg', karma: 10, created: '20 years ago' };

test('uses a successful node-hnapi profile without a fallback request', async ({ mock }) => {
    const fetch = mock.method(globalThis, 'fetch', async () => Response.json(user));
    assert.deepEqual(await getUser('pg', new AbortController().signal), user);
    assert.equal(fetch.mock.callCount(), 1);
    assert.equal(fetch.mock.calls[0].arguments[0], 'https://node-hnapi.herokuapp.com/user/pg');
});

test('uses the matching HNPWA profile when node-hnapi returns an error', async ({ mock }) => {
    const fetch = mock.method(globalThis, 'fetch', async (url: RequestInfo | URL) =>
        String(url).includes('herokuapp.com') ? new Response('Not found', { status: 404 }) : Response.json(user),
    );
    assert.deepEqual(await getUser('pg', new AbortController().signal), user);
    assert.deepEqual(fetch.mock.calls.map((call) => call.arguments[0]), [
        'https://node-hnapi.herokuapp.com/user/pg', 'https://api.hnpwa.com/v0/user/pg.json',
    ]);
});

test('rejects a missing profile from both services', async ({ mock }) => {
    mock.method(globalThis, 'fetch', async () => Response.json(null));
    await assert.rejects(getUser('pg', new AbortController().signal), /Profile unavailable/);
});
