import { NavLink } from 'react-router-dom';
import { useSettings } from '../../shared/settings';
import { SettingsDialog } from '../settings/settings-dialog';

const navigation = [['newest', 'new'], ['show', 'show'], ['ask', 'ask'], ['jobs', 'jobs']];

function scrollTop() {
    window.scrollTo(0, 0);
}

export function Header() {
    const { showSettings, setShowSettings } = useSettings();

    return (
        <header className="site-header">
            <div id="header">
                <NavLink className="home-link" to="/news/1" onClick={scrollTop}>
                    <div className="logo-inner" />
                    <img className="logo" src="/assets/images/logo.svg" alt="Logo" />
                </NavLink>
                <div className="header-text">
                    <div className="left">
                        <span className="header-nav">
                            {navigation.map(([feed, label], index) => (
                                <span key={feed}>
                                    {index > 0 && ' | '}
                                    <NavLink to={`/${feed}/1`} onClick={scrollTop}>{label}</NavLink>
                                </span>
                            ))}
                        </span>
                    </div>
                </div>
                <div className="info">
                    <button type="button" className="settings-toggle" aria-expanded={showSettings}
                        onClick={() => setShowSettings(open => !open)}>
                        <img className="settings" src="/assets/images/cog.svg" alt="Settings" />
                    </button>
                </div>
            </div>
            {showSettings && <SettingsDialog />}
        </header>
    );
}
