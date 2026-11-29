export const themes = ['default', 'night', 'amoledblack'] as const;
export type Theme = (typeof themes)[number];

export interface Settings {
    openLinkInNewTab: boolean;
    theme: Theme;
    titleFontSize: string;
    listSpacing: string;
}
