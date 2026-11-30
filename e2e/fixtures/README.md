# Hacker News contract recordings

The feed fixtures are unmodified JSON responses from `https://node-hnapi.herokuapp.com/<feed>?page=<page>` for pages 1 and 2. The item fixture is the response from `https://node-hnapi.herokuapp.com/item/8863`, which includes nested comments. The profile fixture is the response from `https://api.hnpwa.com/v0/user/pg.json`: the equivalent node-hnapi URL responds with HTTP 404, so the test serves the HNPWA recording for either profile endpoint.

The empty news page and network failures are explicitly synthetic cases in `../contract-fixtures.ts`; all other unmatched external requests fail the test.
