import '@/global.css';

import {
	PlusJakartaSans_600SemiBold,
	PlusJakartaSans_700Bold,
	PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import * as Linking from 'expo-linking';
import { SplashScreen, Stack, usePathname, useRouter } from 'expo-router';
import { ThemeProvider } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Uniwind, useUniwind } from 'uniwind';
import { PortalHost } from '@/components/primitives/portal';
import { AnalyticsConsentPrompt } from '@/components/shared/analytics-consent';
import { AnimatedSplash } from '@/components/shared/animated-splash';
import { ScreenShell } from '@/components/shared/fx';
import { AppOpened } from '@/components/shared/motion';
import { trackScreen } from '@/lib/analytics';
import { useAnalyticsConsent } from '@/lib/analytics-consent';
import { completeGoogleSignIn } from '@/lib/auth';
import { afterSignInPath } from '@/lib/onboarding';
import { appHref } from '@/lib/routes';
import { NAV_THEME, useThemeColors } from '@/lib/theme';
import { useAuthHydrated, useAuthStore } from '@/stores/auth-store';
import { useThemeStore } from '@/stores/theme-store';

export {
	// Catch any errors thrown by the Layout component.
	ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
	// Ensure that reloading on `/modal` keeps a back button present.
	anchor: '(tabs)',
};

void SplashScreen.preventAutoHideAsync().catch(() => {});

function renderScreenLayout({ children }: { children: ReactNode }) {
	return <ScreenShell>{children}</ScreenShell>;
}

export default function RootLayout() {
	// Select actions individually: destructuring the whole store re-renders the root
	// (and the entire navigator) on every auth state change, e.g. isLoading toggles.
	const setAuth = useAuthStore((state) => state.setAuth);
	const setHydrated = useAuthStore((state) => state.setHydrated);
	const refreshUser = useAuthStore((state) => state.refreshUser);
	const hasHydrated = useAuthHydrated();
	const router = useRouter();
	const { theme } = useUniwind();
	const colors = useThemeColors();
	const preference = useThemeStore((state) => state.preference);
	const themeHydrated = useThemeStore((state) => state.hasHydrated);
	const setThemeHydrated = useThemeStore((state) => state.setHydrated);
	const [showSplash, setShowSplash] = useState(true);
	const finishSplash = useCallback(() => setShowSplash(false), []);
	// Fonts never block startup for long: on failure the system font is used instead.
	const [fontsLoaded, fontError] = useFonts({
		PlusJakartaSans_600SemiBold,
		PlusJakartaSans_700Bold,
		PlusJakartaSans_800ExtraBold,
	});
	const ready = hasHydrated && themeHydrated && (fontsLoaded || fontError !== null);
	const pathname = usePathname();
	const analyticsChoice = useAnalyticsConsent((state) => state.choice);

	// One screen_view per route; also right after consent, for the screen being shown.
	useEffect(() => {
		if (analyticsChoice) trackScreen(pathname);
	}, [analyticsChoice, pathname]);
	const screenOptions = useMemo(
		() => ({
			headerStyle: { backgroundColor: colors.background },
			headerShadowVisible: false,
			headerTitleStyle: {
				fontFamily: 'PlusJakartaSans_800ExtraBold',
				fontSize: 17,
				color: colors.foreground,
			},
			headerTintColor: colors.electric,
			contentStyle: { backgroundColor: colors.background },
		}),
		[colors],
	);

	useEffect(() => {
		Uniwind.setTheme(preference);
	}, [preference]);

	useEffect(() => {
		let active = true;
		let subscription: ReturnType<typeof Linking.addEventListener> | undefined;

		const handleDeepLink = async (url: string) => {
			const callback = await completeGoogleSignIn(url);
			if (!active || !callback) return;
			if ('error' in callback) {
				useAuthStore.setState({ error: callback.error, isLoading: false });
				router.replace('/giris');
				return;
			}
			setAuth(callback.jwt, callback.user, callback.returnTo);
			router.replace(appHref(afterSignInPath(callback.user, callback.returnTo)));
		};

		const initialize = async () => {
			// Analytics stays off until this has read the student's saved choice.
			void useAnalyticsConsent.getState().load();
			try {
				await useThemeStore.persist.rehydrate();
			} catch (error) {
				console.error('Failed to restore theme preference:', error);
			} finally {
				if (active) setThemeHydrated(true);
			}

			try {
				await useAuthStore.persist.rehydrate();
			} catch (error) {
				console.error('Failed to restore authentication:', error);
			} finally {
				if (active) setHydrated(true);
			}
			if (!active) return;

			subscription = Linking.addEventListener('url', ({ url }) => {
				void handleDeepLink(url);
			});
			try {
				const initialUrl = await Linking.getInitialURL();
				if (initialUrl) await handleDeepLink(initialUrl);
			} catch (error) {
				console.error('Failed to handle initial link:', error);
			}
			if (!active) return;
			void refreshUser();
		};

		void initialize();
		return () => {
			active = false;
			subscription?.remove();
		};
	}, [refreshUser, router, setAuth, setHydrated, setThemeHydrated]);

	useEffect(() => {
		if (!ready) return;
		void SplashScreen.hideAsync().catch(() => {});
	}, [ready]);

	return (
		<ThemeProvider value={NAV_THEME[theme ?? 'light']}>
			<StatusBar style={showSplash || theme === 'dark' ? 'light' : 'dark'} />
			{ready ? (
				<View
					style={{ flex: 1 }}
					accessibilityElementsHidden={showSplash}
					importantForAccessibility={showSplash ? 'no-hide-descendants' : 'auto'}
					aria-hidden={showSplash}
				>
					<GestureHandlerRootView>
						<AppOpened value={!showSplash}>
							<Stack screenOptions={screenOptions} screenLayout={renderScreenLayout}>
								<Stack.Screen name="(tabs)" options={{ headerShown: false }} />
								<Stack.Screen name="modal" options={{ presentation: 'modal' }} />
							</Stack>
						</AppOpened>
					</GestureHandlerRootView>
				</View>
			) : null}
			<PortalHost />
			{ready && !showSplash ? <AnalyticsConsentPrompt /> : null}
			{showSplash ? <AnimatedSplash ready={ready} onFinish={finishSplash} /> : null}
		</ThemeProvider>
	);
}
