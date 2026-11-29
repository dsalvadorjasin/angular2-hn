import { Component, lazy, useEffect } from 'react';
import type { ComponentType, ReactNode } from 'react';

const reloadKey = (pathname: string) => `hn:chunk-reload:${pathname}`;

class RouteImportError extends Error {
    constructor(cause: unknown) {
        super('Could not load this route', { cause });
    }
}

export function lazyRoute(load: () => Promise<{ default: ComponentType }>) {
    return lazy(() => load().catch(cause => { throw new RouteImportError(cause); }));
}

export function RouteContent({ children, pathname }: { children: ReactNode; pathname: string }) {
    useEffect(() => {
        try {
            sessionStorage.removeItem(reloadKey(pathname));
        } catch {
            // Loading the route does not require access to storage.
        }
    }, [pathname]);
    return children;
}

export class RouteErrorBoundary extends Component<{ children: ReactNode; pathname: string }, { failed: boolean }> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch(error: Error) {
        if (!(error instanceof RouteImportError)) return;
        const key = reloadKey(this.props.pathname);
        try {
            if (sessionStorage.getItem(key)) return;
            sessionStorage.setItem(key, 'true');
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
