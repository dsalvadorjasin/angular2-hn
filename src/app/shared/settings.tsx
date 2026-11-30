import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export const themes = ['default', 'night', 'amoledblack'] as const;
type Theme = (typeof themes)[number];
const darkPreference = '(prefers-color-scheme: dark)';

function useStoredSetting<T extends string>(
    key: string, initial: T | (() => T), parse: (raw: string) => T | undefined,
) {
    const [value, setValue] = useState<T>(() => {
        const stored = localStorage.getItem(key);
        return (stored === null ? undefined : parse(stored)) ?? (typeof initial === 'function' ? initial() : initial);
    });
    useEffect(() => localStorage.setItem(key, value), [key, value]);
    return [value, setValue] as const;
}

function useSettingsState() {
    const [showSettings, setShowSettings] = useState(false);
    const [openLink, setOpenLink] = useStoredSetting<'true' | 'false'>('openLinkInNewTab', 'false', (raw) =>
        raw === 'true' || raw === 'false' ? raw : undefined,
    );
    const [theme, setTheme] = useStoredSetting<Theme>(
        'theme',
        () => window.matchMedia(darkPreference).matches ? 'night' : 'default',
        (raw) => themes.find((name) => name === raw),
    );
    const [titleFontSize, setTitleFontSize] = useStoredSetting('titleFontSize', '16', (raw) => raw || undefined);
    const [listSpacing, setListSpacing] = useStoredSetting('listSpacing', '0', (raw) => raw || undefined);

    useEffect(() => {
        const media = window.matchMedia(darkPreference);
        const onChange = (event: MediaQueryListEvent) => setTheme(event.matches ? 'night' : 'default');
        media.addEventListener('change', onChange);
        return () => media.removeEventListener('change', onChange);
    }, [setTheme]);

    return {
        showSettings, toggleSettings: () => setShowSettings((shown) => !shown),
        openLinkInNewTab: openLink === 'true', toggleNewTab: () => setOpenLink((open) => open === 'true' ? 'false' : 'true'),
        theme, setTheme, titleFontSize, setTitleFontSize, listSpacing, setListSpacing,
    };
}

const Settings = createContext<ReturnType<typeof useSettingsState> | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
    return <Settings.Provider value={useSettingsState()}>{children}</Settings.Provider>;
}

export function useSettings() {
    const settings = useContext(Settings);
    if (!settings) throw new Error('SettingsProvider is required');
    return settings;
}
