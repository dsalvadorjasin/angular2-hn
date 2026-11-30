import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { router } from './app/routes';
import { SettingsProvider } from './app/shared/settings';
import './styles.scss';

const root = document.querySelector('app-root');
if (!root) throw new Error('Application root missing');
createRoot(root).render(
    <SettingsProvider><RouterProvider router={router} future={{ v7_startTransition: true }} /></SettingsProvider>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(console.error);
    }, { once: true });
}
