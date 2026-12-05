import type { ConfigContext, ExpoConfig } from 'expo/config';
// Shared with react-native.config.js, which must be CommonJS.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { androidFile, iosFile, firebaseEnabled } = require('./firebase.config');

/**
 * app.json plus Firebase Analytics, added only when the Firebase config files exist
 * (firebase.config.js). Without them every build still works; analytics stays off.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
	const base = config as ExpoConfig;
	if (!firebaseEnabled) return base;

	return {
		...base,
		android: {
			...base.android,
			googleServicesFile: androidFile,
			// Google's measurement library asks for the advertising ID; the app never collects it
			// (firebase.json), so the permissions are removed and Play's ad-ID declaration is "no".
			blockedPermissions: [
				...(base.android?.blockedPermissions ?? []),
				'com.google.android.gms.permission.AD_ID',
				'android.permission.ACCESS_ADSERVICES_AD_ID',
				'android.permission.ACCESS_ADSERVICES_ATTRIBUTION',
			],
		},
		ios: { ...base.ios, googleServicesFile: iosFile },
		plugins: [
			// The plain 'expo-build-properties' entry of app.json is replaced by the configured one below.
			...(base.plugins ?? []).filter((plugin) => plugin !== 'expo-build-properties'),
			// CocoaPods instead of Swift Package Manager, so static frameworks work (RNFB v26).
			['@react-native-firebase/app', { ios: { disableSPM: true } }],
			// No IDFA: the app does no advertising, and iOS then needs no tracking prompt.
			['@react-native-firebase/analytics', { ios: { withoutAdIdSupport: true } }],
			['expo-build-properties', { ios: { useFrameworks: 'static' } }],
		],
	};
};
