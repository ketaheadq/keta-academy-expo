/**
 * Web build of the app (expo start --web): no analytics. The website itself measures with GA4;
 * the native implementation is analytics.native.ts.
 */
type Params = Record<string, string | number | boolean>;

export function isAnalyticsAvailable(): boolean {
	return false;
}

export async function applyAnalyticsConsent(_allow: boolean): Promise<void> {}

export function trackScreen(_path: string): void {}

export function trackEvent(_name: string, _params: Params = {}): void {}
