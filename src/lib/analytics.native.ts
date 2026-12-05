import Constants, { ExecutionEnvironment } from 'expo-constants';
import { TurboModuleRegistry } from 'react-native';

/**
 * Firebase Analytics (GA4) on iOS and Android, same property and event names as the website.
 *
 * Nothing is sent until the student allows it (analytics-consent.ts): firebase.json turns
 * collection and every consent signal off by default; `applyAnalyticsConsent` turns
 * analytics (never ads) on, and back off. In Expo Go, or before the Firebase config files
 * are added (firebase.config.js), every function here does nothing.
 */
type AnalyticsModule = typeof import('@react-native-firebase/analytics');
type Params = Record<string, string | number | boolean>;

let firebase: AnalyticsModule | null | undefined;
let granted = false;

function load(): AnalyticsModule | null {
	if (firebase !== undefined) return firebase;
	firebase = null;
	if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return firebase;
	// A build without the Firebase config files has no native module (react-native.config.js).
	// Look for it before requiring the library: Metro reports an error thrown inside a lazy
	// `require` as fatal before the try/catch below can see it, and a release build then
	// stops on a blank screen. This is the same lookup the library does when it loads.
	if (!TurboModuleRegistry.get('NativeRNFBTurboApp')) return firebase;
	try {
		// Required lazily, so builds without Firebase never evaluate the library.
		const app =
			// eslint-disable-next-line @typescript-eslint/no-require-imports
			require('@react-native-firebase/app') as typeof import('@react-native-firebase/app');
		if (app.getApps().length > 0) {
			// eslint-disable-next-line @typescript-eslint/no-require-imports
			firebase = require('@react-native-firebase/analytics') as AnalyticsModule;
		}
	} catch {
		firebase = null;
	}
	return firebase;
}

/** Whether this build can send analytics at all (a configured native build). */
export function isAnalyticsAvailable(): boolean {
	return load() !== null;
}

export async function applyAnalyticsConsent(allow: boolean): Promise<void> {
	const fb = load();
	granted = allow && fb !== null;
	if (!fb) return;
	try {
		const analytics = fb.getAnalytics();
		await fb.setConsent(analytics, {
			analytics_storage: allow,
			ad_storage: false,
			ad_user_data: false,
			ad_personalization: false,
		});
		await fb.setAnalyticsCollectionEnabled(analytics, allow);
		// Withdrawn: forget this device's analytics id and anything not yet sent.
		if (!allow) await fb.resetAnalyticsData(analytics);
	} catch (error) {
		console.error('Could not update analytics consent:', error);
	}
}

export function trackScreen(path: string): void {
	const fb = load();
	if (!granted || !fb) return;
	fb.logScreenView(fb.getAnalytics(), { screen_name: path, screen_class: path }).catch(() => {});
}

export function trackEvent(name: string, params: Params = {}): void {
	const fb = load();
	if (!granted || !fb) return;
	try {
		fb.logEvent(fb.getAnalytics(), name, { platform: 'app', ...params });
	} catch (error) {
		console.error(`Could not log analytics event ${name}:`, error);
	}
}
