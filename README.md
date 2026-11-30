<p align="center">
  <a href="https://angular2-hn.firebaseapp.com">
    <img alt="Angular 2 HN" title="Angular 2 HN" src="http://i.imgur.com/J303pQ4.png" width="150">
  </a>
</p>

<p align="center">
  A progressive Hacker News client built with React and Vite
</p>

<p align="center">
  <a href="https://angular2-hn.firebaseapp.com">View App</a>
</p>

<p align="center">
  <a href="/CONTRIBUTING.md"><img alt="PRs Welcome" src="https://img.shields.io/badge/PRs-welcome-brightgreen.svg"></a>
  <a href="https://travis-ci.org/housseindjirdeh/angular2-hn"><img alt="Build Status" src="https://travis-ci.org/housseindjirdeh/angular2-hn.svg?branch=master"></a>
</p>

---

:zap: **Fast:** Service Worker App Shell + Dynamic Content model to achieve faster load times with and without a network.

:iphone: **Responsive:** Completely responsive UI that can be installed to your mobile home screen to provide a native feel.

:rocket: **Progressive:** [Lighthouse](https://github.com/GoogleChrome/lighthouse) score of 87/100.

<p align="center">
  <img src = "http://i.imgur.com/fzJzLFO.png" width=500>
</p>

## Mobile Preview

<p align="center">
  <img src = "http://i.imgur.com/ZloA1hn.gif">
</p>

## Laptop Preview

<p align="center">
  <img src = "http://i.imgur.com/MrKHaln.gif">
</p>

## Offline Support

The production build uses [Workbox](https://developer.chrome.com/docs/workbox/) to precache the app shell and cache static assets on demand. API responses are not cached. Feeds and stories use node-hnapi; user profiles fall back to HNPWA if node-hnapi fails.

Keep `dist/ngsw-worker.js` at its existing URL when deploying. It retires the old Angular service worker without navigating open tabs. The first reload can still show the cached Angular shell; reload again if necessary. A still-open Angular tab can also fail to load lazy routes after the deployment until it reloads. On React, a stale route chunk triggers one automatic reload at the same URL, then offers a manual retry.

## Manifest

The Web App Manifest lets compatible browsers install the app to the home screen. The migration preserves its original start URL and install identity.

<p align="center">
  <img src = "http://i.imgur.com/1RaaNkr.png">
</p>

## Themes

Built in theme engine!

Current themes:
* Default
* Night
* Black (AMOLED)

More to come!

## Areas of improvement

 - Realtime updating using the Firebase SDK (may need to add option to settings so service worker can still rely on REST endpoints)
 - Server side rendering

Feel free to send me feedback on [twitter](https://twitter.com/hdjirdeh) or [file an issue](https://github.com/hdjirdeh/angular2-hn/issues/new)! Feature requests are always welcome.

## Development and checks

Use Node.js 24 LTS and npm:

```sh
npm ci
npm run dev                # http://localhost:5173
npm run build              # Deploy dist/ to Firebase Hosting
npm run preview            # http://localhost:4173, with the production worker
npm run typecheck && npm run lint
npm test                   # Unit tests
npx playwright install chromium
npm run test:e2e           # Fixture-backed browser contract against React
```

### Angular reference and service-worker upgrade test

The default-branch Angular baseline is commit `f6cc578` and uses Node.js **14.21.3** and Yarn Classic. From the React checkout:

```sh
git worktree add --detach ../angular2-hn-angular-reference f6cc578
cd ../angular2-hn-angular-reference
nvm use 14.21.3
yarn install --frozen-lockfile
npx ng build --configuration=production
npx ng serve --port 4200   # Optional: serve the Angular contract reference
```

Back in the React checkout on Node 24, run `BASE_URL=http://localhost:4200 npm run test:e2e -- --grep-invert @react-only` to run the browser suite against Angular, excluding React-only regressions. Run `npm run test:pwa` to build React and exercise the real Angular-to-Workbox upgrade on one origin, offline navigation, and stale chunks. Set `ANGULAR_DIST` if the production Angular output is not at `../angular2-hn-angular-reference/dist/angular-hnpwa`.

## Contributors

A million thanks to some awesome people :)

* [Ashwin Sureshkumar](https://github.com/ashwin-sureshkumar)
* [Mateusz](https://github.com/mateuszwitkowski)
* [Jordi Collell](https://github.com/jordic)
* [Ben Brooks](https://github.com/bbrks)
* [Zach Berger](https://github.com/zachberger)
* [blAck PR](https://github.com/blackpr)
* [Bram Borggreve](https://github.com/beeman)
* [Antonio Indrianjafy](https://github.com/Antogin)
* [Addy Osmani](https://github.com/addyosmani)
* [Majid Hajian](https://github.com/mhadaily)
* [Jeff Cross](https://github.com/jeffbcross)
* [Minko Gechev](https://github.com/mgechev)
