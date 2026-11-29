import type { Theme } from '../../shared/models/settings';
import { useSettings } from '../../shared/settings';

const labels: Record<Theme, string> = { default: 'Default', night: 'Night', amoledblack: 'Black (AMOLED)' };
const themes = Object.keys(labels) as Theme[];

export function SettingsDialog() {
    const {
        openLinkInNewTab, setOpenLinkInNewTab, theme, setTheme, titleFontSize, setTitleFontSize,
        listSpacing, setListSpacing, setShowSettings,
    } = useSettings();

    return (
        <div id="popup1" className="overlay">
            <div className="popup" role="dialog" aria-labelledby="settings-title">
                <h1 id="settings-title">Settings</h1>
                <hr />
                <button type="button" className="close" aria-label="Close settings" onClick={() => setShowSettings(false)}>×</button>
                <div className="content">
                    <div className="control-section">
                        <h2>Links</h2>
                        <label>
                            <input type="checkbox" checked={openLinkInNewTab} onChange={event => setOpenLinkInNewTab(event.target.checked)} />
                            {' Open links in a new tab'}
                        </label>
                    </div>
                    <div className="theme-controls">
                        <div className="control-section">
                            <h2>Select a theme</h2>
                            {themes.map(option => (
                                <div key={option}>
                                    <label>
                                        <input name="theme" type="radio" value={option} checked={theme === option}
                                            onChange={() => setTheme(option)} />
                                        {' '}{labels[option]}
                                    </label>
                                </div>
                            ))}
                        </div>
                        <div className="control-section">
                            <h2>Change Font</h2>
                            <div>
                                <label>
                                    Font size:
                                    <input type="number" min="1" value={titleFontSize} onChange={event => setTitleFontSize(event.target.value)} />
                                </label>
                            </div>
                            <div>
                                <label>
                                    List spacing:
                                    <input type="number" min="0" value={listSpacing} onChange={event => setListSpacing(event.target.value)} />
                                </label>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
