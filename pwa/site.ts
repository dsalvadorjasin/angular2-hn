import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const reactDist = fileURLToPath(new URL('../dist/', import.meta.url));
const angularDist = resolve(process.env.ANGULAR_DIST ??
    fileURLToPath(new URL('../../angular2-hn-angular-reference/dist/angular-hnpwa/', import.meta.url)));
const mime: Record<string, string> = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
};

async function assertAngularBuild() {
    const manifestFile = resolve(angularDist, 'ngsw.json');
    const manifest = JSON.parse(await readFile(manifestFile, 'utf8').catch(() => {
        throw new Error(`Build the real Angular production reference first (see README); missing ${manifestFile}`);
    })) as { hashTable: Record<string, string> };
    await Promise.all(Object.entries(manifest.hashTable).map(async ([path, hash]) => {
        const contents = await readFile(resolve(angularDist, `.${path}`));
        if (createHash('sha1').update(contents).digest('hex') !== hash) throw new Error(`Invalid Angular asset hash: ${path}`);
    }));
}

export async function startSite(initialVersion: 'angular' | 'react') {
    if (initialVersion === 'angular') await assertAngularBuild();
    const state = {
        version: initialVersion,
        chunkFailure: 0 as 0 | 404 | 200,
        documents: [] as string[],
        workerRequests: [] as string[],
    };
    const server = createServer(async (request, response) => {
        const url = new URL(request.url ?? '/', 'http://localhost');
        const pathname = url.pathname;
        if (pathname === '/ngsw-worker.js') state.workerRequests.push(state.version);
        const root = state.version === 'angular' ? angularDist : resolve(reactDist);
        const isDocument = !extname(pathname);
        if (isDocument) state.documents.push(pathname);
        const chunkFailure = state.version === 'react' && /^\/assets\/User-[^/]+\.js$/.test(pathname)
            ? state.chunkFailure : 0;
        if (chunkFailure === 404) {
            response.writeHead(404).end();
            return;
        }
        const file = resolve(root, isDocument || chunkFailure === 200 ? 'index.html' : `.${pathname}`);
        if (!file.startsWith(root + sep)) {
            response.writeHead(404).end();
            return;
        }
        try {
            const body = await readFile(file);
            response.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
            response.end(body);
        } catch {
            response.writeHead(404).end();
        }
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('PWA test server missing address');
    return {
        state,
        origin: `http://127.0.0.1:${address.port}`,
        close: () => new Promise<void>((done) => {
            server.close(() => done());
            server.closeAllConnections();
        }),
    };
}
