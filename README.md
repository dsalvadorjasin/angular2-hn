<p align="center">
  <a href="https://angular2-hn.firebaseapp.com">
    <img alt="Angular 2 HN" title="Angular 2 HN" src="http://i.imgur.com/J303pQ4.png" width="150">
  </a>
</p>

<p align="center">
  A progressive Hacker News client built with React
</p>

<p align="center">
  <a href="https://angular2-hn.firebaseapp.com">View App</a>
</p>

<p align="center">
  <a href="/CONTRIBUTING.md"><img alt="PRs Welcome" src="https://img.shields.io/badge/PRs-welcome-brightgreen.svg"></a>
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

Vite PWA uses [Workbox](https://workboxjs.org/) to precache the production app shell and static assets, including the lazy item and profile routes. The service worker also caches successful HN API responses, so previously visited pages can be reopened offline. Pages whose data was not cached show the offline/error state.

The production build keeps a retirement worker at the legacy Angular service-worker URL so existing installs can transition to the new app on reload.

## Manifest

With Chromium based browsers for Android (Chrome, Opera, etc...), Angular 2 HN includes a Web App Manifest that allows you to install to your homescreen.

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

## Development

Use Node.js 22.13+ (22 LTS) or 24+; the migration was verified on Node.js 24.22.2.

```sh
npm ci
npm run dev                 # http://127.0.0.1:5173 (npm start also works)
npm run typecheck
npm run lint
npm run build               # production assets and service worker in dist/
npm run preview             # serve the production build at http://127.0.0.1:4173
npx playwright install chromium
npm test                    # starts/reuses the dev server and runs the fixture-based contract
```

To run the same tests against an already running build, set its origin:

```sh
BASE_URL=http://127.0.0.1:4173 npm run e2e
```

The dev server does not register the service worker. With the production preview
running, use `npm run test:pwa` to verify cached data and navigation offline in Chromium.
When deploying `dist/`, serve `index.html` for client-side routes and use HTTPS.
The first reload of a tab still controlled by the Angular service worker can
show the cached Angular shell while the browser checks for an update. After the
retirement worker has run, a subsequent reload or full navigation loads React
without redirecting back to the route the tab originally opened.

### Reproducing the Angular baseline

The unchanged Playwright specifications were first run against Angular in
commit `cc4111e`. In a separate worktree at that commit, run:

```sh
npx -y -p node@14 -p yarn@1 -c 'yarn install --frozen-lockfile --ignore-engines'
npx -y -p node@14 -c './node_modules/.bin/ng build'
npx -y -p node@14 -c './node_modules/.bin/ng serve --host 127.0.0.1 --port 4200'
```

Angular was verified on Node.js 14.21.3. Playwright itself requires modern
Node.js: in another terminal in that worktree, use Node.js 22 or 24 and run
`npx playwright install chromium`, then `npm run e2e`.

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
