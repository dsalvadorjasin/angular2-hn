import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, useLocation, useRouteError } from 'react-router-dom';
import { App } from './App';
import { Feed } from './feeds/Feed';
import { feedTypes } from './shared/api';
import { Loader } from './shared/presentation';

const ItemDetails = lazy(() => import('./item-details/ItemDetails'));
const User = lazy(() => import('./user/User'));
const reloadKey = (path: string) => `hn:chunk-reload:${path}`;

function ReadyRoute({ children }: { children: ReactNode }) {
    const { pathname } = useLocation();
    useEffect(() => sessionStorage.removeItem(reloadKey(pathname)), [pathname]);
    return children;
}

function RouteError() {
    const { pathname } = useLocation();
    const error = useRouteError();
    const chunkUnavailable = error instanceof Error &&
        /failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed|unable to preload css/i.test(error.message);
    useEffect(() => {
        const key = reloadKey(pathname);
        if (chunkUnavailable && !sessionStorage.getItem(key)) {
            sessionStorage.setItem(key, '1');
            window.location.reload();
        }
    }, [chunkUnavailable, pathname]);
    return <section role="alert">
        <p>{chunkUnavailable ? 'This page could not load after an update.' : 'This page could not be opened.'}</p>
        <button type="button" onClick={() => window.location.reload()}>Reload page</button>
    </section>;
}

export const router = createBrowserRouter([{
    path: '/',
    element: <App />,
    children: [
        { index: true, element: <Navigate replace to="/news/1" /> },
        ...feedTypes.map((feed) => ({ path: `${feed}/:page`, element: <ReadyRoute><Feed feed={feed} /></ReadyRoute> })),
        { path: 'item/:id', errorElement: <RouteError />, element: <Suspense fallback={<Loader />}>
            <ItemDetailsRoute />
        </Suspense> },
        { path: 'user/:id', errorElement: <RouteError />, element: <Suspense fallback={<Loader />}>
            <UserRoute />
        </Suspense> },
        { path: '*', element: <p role="alert">Page not found.</p> },
    ],
}], { future: { v7_relativeSplatPath: true } });

function ItemDetailsRoute() {
    return <ReadyRoute><ItemDetails /></ReadyRoute>;
}

function UserRoute() {
    return <ReadyRoute><User /></ReadyRoute>;
}
