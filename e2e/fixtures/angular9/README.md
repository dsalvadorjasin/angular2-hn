# Legacy Angular service worker

`ngsw-worker.js.gz` contains an unmodified copy of `package/ngsw-worker.js`
from [@angular/service-worker 9.0.1](https://registry.npmjs.org/@angular/service-worker/-/service-worker-9.0.1.tgz),
the version pinned by the Angular baseline's lockfile. It is used only by
the browser upgrade test; the React build does not serve this fixture.
See [LICENSE](LICENSE).
