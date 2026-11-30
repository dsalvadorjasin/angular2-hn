import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useSettings, themes } from './shared/settings';

const labels = ['Default', 'Night', 'Black (AMOLED)'];

function Settings() {
    const settings = useSettings();
    return <app-settings><div id="popup1" className="overlay">
        <div className="popup">
            <h1>Settings</h1><hr />
            <span className="close" role="button" tabIndex={0} aria-label="Close settings" onClick={settings.toggleSettings}
                onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') settings.toggleSettings(); }}>×</span>
            <div className="content">
                <div className="control-section">
                    <h2>Links</h2>
                    <label><input type="checkbox" checked={settings.openLinkInNewTab} onChange={settings.toggleNewTab} /> Open links in a new tab</label>
                </div>
                <div className="theme-controls">
                    <div className="control-section">
                        <h2>Select a theme</h2>
                        {themes.map((theme, i) => <div key={theme}>
                            <label><input name="theme" type="radio" value={theme} checked={settings.theme === theme}
                                onChange={() => settings.setTheme(theme)} /> {labels[i]}</label>
                        </div>)}
                    </div>
                    <div className="control-section">
                        <h2>Change Font</h2>
                        <div><label>Font size:<input min="1" value={settings.titleFontSize} type="number"
                            onChange={(event) => settings.setTitleFontSize(event.target.value)} /></label></div>
                        <div><label>List spacing:<input min="0" value={settings.listSpacing} type="number"
                            onChange={(event) => settings.setListSpacing(event.target.value)} /></label></div>
                    </div>
                </div>
            </div>
        </div>
    </div></app-settings>;
}

function Header() {
    const { showSettings, toggleSettings } = useSettings();
    const scrollTop = () => window.scrollTo(0, 0);
    return <app-header><header>
        <div id="header">
            <NavLink className="home-link" to="/news/1" onClick={scrollTop}>
                <div className="logo-inner" />
                <img className="logo" src="/assets/images/logo.svg" alt="Logo" />
            </NavLink>
            <div className="header-text"><div className="left"><span className="header-nav">
                <NavLink to="/newest/1" onClick={scrollTop}>new</NavLink>{' | '}
                <NavLink to="/show/1" onClick={scrollTop}>show</NavLink>{' | '}
                <NavLink to="/ask/1" onClick={scrollTop}>ask</NavLink>{' | '}
                <NavLink to="/jobs/1" onClick={scrollTop}>jobs</NavLink>
            </span></div></div>
            <div className="info"><img className="settings" src="/assets/images/cog.svg" alt="Settings" role="button" tabIndex={0}
                onClick={toggleSettings} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') toggleSettings(); }} /></div>
        </div>
        {showSettings && <Settings />}
    </header></app-header>;
}

function Footer() {
    return <app-footer><div id="footer">
        <p>Show this project some ❤ on <a href="https://github.com/hdjirdeh/angular2-hn" target="_blank" rel="noopener">GitHub</a></p>
    </div></app-footer>;
}

export function App() {
    const { theme } = useSettings();
    const { pathname, search, hash } = useLocation();
    useEffect(() => {
        const analytics = (window as Window & { ga?: (...params: string[]) => void }).ga;
        analytics?.('set', 'page', pathname + search + hash);
        analytics?.('send', 'pageview');
    }, [pathname, search, hash]);
    return <div className={theme}>
        <div className="body-cover" />
        <div className="wrapper">
            <Header />
            <router-outlet />
            <Outlet />
            <Footer />
        </div>
    </div>;
}
