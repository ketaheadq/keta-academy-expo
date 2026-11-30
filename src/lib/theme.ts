import { DarkTheme, DefaultTheme, type Theme } from '@react-navigation/native';
import { useUniwind } from 'uniwind';

// Mirrors the tokens in src/global.css (palette shared with the web frontend). Imperative consumers (SVG `color`, React
// Navigation themes, native props that take no class names) need literal values,
// so the two have to be edited together.
export const BRAND = {
	ink: '#171a15',
	bone: '#f7f9f2',
	lime: '#c9f66f',
	violet: '#6558f5',
	lilac: '#a69dff',
	coral: '#ff795b',
} as const;

export const THEME = {
	light: {
		background: '#f3f4ee',
		foreground: '#171a15',
		card: '#fcfdf8',
		cardForeground: '#22261f',
		popover: '#fcfdf8',
		popoverForeground: '#171a15',
		primary: '#171a15',
		primaryForeground: '#f7f9f2',
		secondary: '#e5e8de',
		secondaryForeground: '#30372c',
		muted: '#e9ece3',
		mutedForeground: '#687160',
		accent: '#6558f5',
		accentForeground: '#ffffff',
		electric: '#6558f5',
		glow: '#c9f66f',
		hero: '#171a15',
		heroForeground: '#f7f9f2',
		destructive: '#d63c2f',
		destructiveForeground: '#ffffff',
		border: '#cfd5c7',
		input: '#c7cebf',
		ring: '#6558f5',
		success: '#4f7c3a',
		warning: '#a16207',
		info: '#6558f5',
		radius: '16px',
		chart1: '#171a15',
		chart2: '#c9f66f',
		chart3: '#6558f5',
		chart4: '#ff795b',
		chart5: '#8a9480',
		/** Ambient aurora blobs behind every screen. */
		aurora: ['rgba(201,246,111,0.38)', 'rgba(101,88,245,0.26)', 'rgba(255,121,91,0.2)'],
		gridLine: 'rgba(23,26,21,0.06)',
		glass: 'rgba(252,253,248,0.78)',
		hairline: 'rgba(23,26,21,0.1)',
	},
	dark: {
		background: '#11140f',
		foreground: '#f3f6ec',
		card: '#191e16',
		cardForeground: '#e5eadf',
		popover: '#20261c',
		popoverForeground: '#f3f6ec',
		primary: '#c9f66f',
		primaryForeground: '#171a15',
		secondary: '#252c20',
		secondaryForeground: '#d7dece',
		muted: '#1d2419',
		mutedForeground: '#a2ad97',
		accent: '#c9f66f',
		accentForeground: '#171a15',
		electric: '#a69dff',
		glow: '#c9f66f',
		hero: '#171a15',
		heroForeground: '#f7f9f2',
		destructive: '#ff8a78',
		destructiveForeground: '#171a15',
		border: '#343d2e',
		input: '#3c4735',
		ring: '#c9f66f',
		success: '#a6d84d',
		warning: '#facc15',
		info: '#a69dff',
		radius: '16px',
		chart1: '#c9f66f',
		chart2: '#a69dff',
		chart3: '#f3f6ec',
		chart4: '#ff967f',
		chart5: '#46513d',
		aurora: ['rgba(201,246,111,0.22)', 'rgba(166,157,255,0.24)', 'rgba(255,150,127,0.14)'],
		gridLine: 'rgba(243,246,236,0.045)',
		glass: 'rgba(25,30,22,0.72)',
		hairline: 'rgba(243,246,236,0.09)',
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
			primary: THEME.light.accent,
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
			primary: THEME.dark.accent,
			text: THEME.dark.foreground,
		},
	},
};
