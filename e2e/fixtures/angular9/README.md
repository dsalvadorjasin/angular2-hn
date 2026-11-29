# Legacy Angular service worker

`ngsw-worker.js.gz` contains an unmodified copy of `package/ngsw-worker.js`
from [@angular/service-worker 9.0.1](https://registry.npmjs.org/@angular/service-worker/-/service-worker-9.0.1.tgz),
the version pinned by the Angular baseline's lockfile. It is used only by
the browser upgrade test; the React build does not serve this fixture.
See [LICENSE](LICENSE).

`app.json.gz` holds every file in the Angular production build's `ngsw.json`
hash table, plus `ngsw.json` and `manifest.json`, from `cc4111e` (`ng build --prod` on Node
14.21.3). It is a gzip-compressed JSON map from URL paths to base64 file
contents, so the server can return the original bytes and manifest hashes.
It includes the real Angular router and discussion route. The build's
[third-party notices](3rdpartylicenses.txt) are included alongside it.
