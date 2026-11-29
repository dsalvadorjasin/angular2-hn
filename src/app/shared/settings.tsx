import { createContext, useContext, useEffect, useState } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import { themes } from './models/settings';
import type { Settings, Theme } from './models/settings';

type SetValue<T> = Dispatch<SetStateAction<T>>;
type Preferences = Settings & {
    showSettings: boolean;
    setShowSettings: SetValue<boolean>;
    setOpenLinkInNewTab: SetValue<boolean>;
    setTheme: SetValue<Theme>;
    setTitleFontSize: SetValue<string>;
    setListSpacing: SetValue<string>;
};

const SettingsContext = createContext<Preferences | null>(null);
const colorScheme = '(prefers-color-scheme: dark)';

function useLocalStorage<T>(key: string, read: (value: string | null) => T) {
    const [value, setValue] = useState(() => {
        try {
            return read(localStorage.getItem(key));
        } catch {
            return read(null);
        }
    });

    useEffect(() => {
        try {
            localStorage.setItem(key, String(value));
        } catch {
            // Preferences still work for the current page if storage is unavailable.
        }
    }, [key, value]);

    return [value, setValue] as const;
}

export function SettingsProvider({ children }: { children: ReactNode }) {
    const [showSettings, setShowSettings] = useState(false);
    const [openLinkInNewTab, setOpenLinkInNewTab] = useLocalStorage('openLinkInNewTab', saved => saved === 'true');
    const [theme, setTheme] = useLocalStorage<Theme>('theme', saved =>
        themes.find(option => option === saved) ?? (matchMedia(colorScheme).matches ? 'night' : 'default')
    );
    const [titleFontSize, setTitleFontSize] = useLocalStorage('titleFontSize', saved => saved || '16');
    const [listSpacing, setListSpacing] = useLocalStorage('listSpacing', saved => saved || '0');

    useEffect(() => {
        const media = matchMedia(colorScheme);
        const handleChange = (event: MediaQueryListEvent) => setTheme(event.matches ? 'night' : 'default');
        media.addEventListener('change', handleChange);
        return () => media.removeEventListener('change', handleChange);
    }, [setTheme]);

    return (
        <SettingsContext.Provider value={{
            showSettings, setShowSettings, openLinkInNewTab, setOpenLinkInNewTab, theme, setTheme,
            titleFontSize, setTitleFontSize, listSpacing, setListSpacing,
        }}>
            {children}
        </SettingsContext.Provider>
    );
}

export function useSettings() {
    const settings = useContext(SettingsContext);
    if (!settings) throw new Error('useSettings requires a SettingsProvider');
    return settings;
}
