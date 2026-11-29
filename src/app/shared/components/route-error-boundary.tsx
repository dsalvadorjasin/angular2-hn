import { Component, lazy } from 'react';
import type { ComponentType, ReactNode } from 'react';

const reloadKey = 'hn:chunk-reload';

class RouteImportError extends Error {
    constructor(cause: unknown) {
        super('Could not load this route', { cause });
    }
}

export function lazyRoute(load: () => Promise<{ default: ComponentType }>) {
    return lazy(async () => {
        const route = await load().catch(cause => { throw new RouteImportError(cause); });
        try {
            sessionStorage.removeItem(reloadKey);
        } catch {
            // Loading the route does not require access to storage.
        }
        return route;
    });
}

export class RouteErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch(error: Error) {
        if (!(error instanceof RouteImportError)) return;
        try {
            if (sessionStorage.getItem(reloadKey)) return;
            sessionStorage.setItem(reloadKey, 'true');
        } catch {
            return;
        }
        window.location.reload();
    }

    render() {
        if (!this.state.failed) return this.props.children;

        return (
            <main role="alert">
                <p>Could not display this page.</p>
                <button type="button" onClick={() => window.location.reload()}>Reload page</button>
            </main>
        );
    }
}
