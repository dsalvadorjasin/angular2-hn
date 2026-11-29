# HN API fixtures

`hn-fixtures.json` records pages 1 and 2 of the five feeds and item 1 from
`https://node-hnapi.herokuapp.com`. The `pg` profile uses the equivalent
`https://api.hnpwa.com/v0/user/pg.json` response: node-hnapi returned HTTP 404
for the original profile endpoint when the fixtures were recorded.

The original Angular app emits Chromium's unload-policy diagnostic. The
redirect smoke test ignores that exact message and still fails on uncaught
exceptions and other browser console errors.
