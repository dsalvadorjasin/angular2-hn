import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from './core/footer/footer';
import { Header } from './core/header/header';
import { Feed } from './feeds/feed/feed';
import { Loader } from './shared/components/loader/loader';
import { feedTypes } from './shared/models/feed-type.type';
import { useSettings } from './shared/settings';

const ItemPage = lazy(() => import('./item-details/item-details'));
const UserPage = lazy(() => import('./user/user'));

export function App() {
    const { theme } = useSettings();
    const { pathname, search } = useLocation();

    useEffect(() => {
        if (pathname === '/') return;
        const ga = (window as Window & { ga?: (...args: string[]) => void }).ga;
        ga?.('set', 'page', pathname + search);
        ga?.('send', 'pageview');
    }, [pathname, search]);

    return (
        <div className={theme}>
            <div className="body-cover" />
            <div className="wrapper">
                <Header />
                <Suspense fallback={<Loader />}>
                    <Routes>
                        <Route path="/" element={<Navigate to="/news/1" replace />} />
                        {feedTypes.map(feed => <Route key={feed} path={`/${feed}/:page`} element={<Feed feedType={feed} />} />)}
                        <Route path="/item/:id" element={<ItemPage />} />
                        <Route path="/user/:id" element={<UserPage />} />
                        <Route path="*" element={null} />
                    </Routes>
                </Suspense>
                <Footer />
            </div>
        </div>
    );
}
