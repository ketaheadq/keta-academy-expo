import { DarkTheme, DefaultTheme, type Theme } from 'expo-router/react-navigation';
import { Platform } from 'react-native';
import { useUniwind } from 'uniwind';

// Mirrors the tokens in src/global.css (palette shared with the web frontend). Imperative consumers (SVG `color`, React
// Navigation themes, native props that take no class names) need literal values,
// so the two have to be edited together.
export const BRAND = {
	ink: '#0f172a',
	bone: '#f7f8fc',
	/** Historical names kept from the previous palette, like the web frontend does. */
	lime: '#f5a524', // amber highlight
	violet: '#2952e3', // action blue
	lilac: '#8fa8ff', // light blue on dark panels
	coral: '#ff795b',
} as const;

/** Platform monospace for code; the theme's `font-mono` is a sans label face, like the web's. */
export const CODE_FONT = Platform.select({ ios: 'Menlo', default: 'monospace' });

export const THEME = {
	light: {
		background: '#f7f8fc',
		foreground: '#0f172a',
		card: '#ffffff',
		cardForeground: '#0f172a',
		popover: '#ffffff',
		popoverForeground: '#0f172a',
		primary: '#2952e3',
		primaryForeground: '#ffffff',
		secondary: '#eef1f7',
		secondaryForeground: '#1e293b',
		muted: '#eef1f7',
		mutedForeground: '#5b6478',
		accent: '#f5a524',
		accentForeground: '#0f172a',
		electric: '#2952e3',
		glow: '#f5a524',
		hero: '#0f172a',
		heroForeground: '#f7f8fc',
		destructive: '#c4321f',
		destructiveForeground: '#ffffff',
		border: '#e3e7f0',
		input: '#d5dbe7',
		ring: '#2952e3',
		success: '#2b8a3e',
		warning: '#b45309',
		info: '#2952e3',
		radius: '14px',
		chart1: '#2952e3',
		chart2: '#f5a524',
		chart3: '#0f172a',
		chart4: '#8792a8',
		chart5: '#e8eeff',
		/** Soft card shadow (the palette is calm: no glows). */
		shadow: '0 1px 2px rgba(15,23,42,0.04), 0 16px 40px -28px rgba(15,23,42,0.28)',
	},
	dark: {
		background: '#0b1120',
		foreground: '#e2e8f0',
		card: '#111a2e',
		cardForeground: '#e2e8f0',
		popover: '#16213a',
		popoverForeground: '#e2e8f0',
		primary: '#6b8cff',
		primaryForeground: '#0b1120',
		secondary: '#1e293b',
		secondaryForeground: '#cbd5e1',
		muted: '#16213a',
		mutedForeground: '#94a3b8',
		accent: '#fbbf24',
		accentForeground: '#0f172a',
		electric: '#8fa8ff',
		glow: '#fbbf24',
		hero: '#0f172a',
		heroForeground: '#f7f8fc',
		destructive: '#ff8a78',
		destructiveForeground: '#0f172a',
		border: '#243049',
		input: '#2c3a57',
		ring: '#8fa8ff',
		success: '#4ade80',
		warning: '#fbbf24',
		info: '#8fa8ff',
		radius: '14px',
		chart1: '#6b8cff',
		chart2: '#fbbf24',
		chart3: '#e2e8f0',
		chart4: '#8792a8',
		chart5: '#243049',
		shadow: '0 24px 60px -30px rgba(0,0,0,0.7)',
	},
} as const;

export type AppTheme = (typeof THEME)['light' | 'dark'];

export function useThemeColors(): AppTheme {
	const { theme } = useUniwind();
	return THEME[theme];
}

export const NAV_THEME: Record<'light' | 'dark', Theme> = {
	light: {
		...DefaultTheme,
		colors: {
			background: THEME.light.background,
			border: THEME.light.border,
			card: THEME.light.card,
			notification: THEME.light.destructive,
			primary: THEME.light.primary,
			text: THEME.light.foreground,
		},
	},
	dark: {
		...DarkTheme,
		colors: {
			background: THEME.dark.background,
			border: THEME.dark.border,
			card: THEME.dark.card,
			notification: THEME.dark.destructive,
			primary: THEME.dark.primary,
			text: THEME.dark.foreground,
		},
	},
};
