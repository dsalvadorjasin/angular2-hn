import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './app/app';
import { SettingsProvider } from './app/shared/settings';
import './styles.scss';

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <SettingsProvider><App /></SettingsProvider>
        </BrowserRouter>
    </StrictMode>
);
