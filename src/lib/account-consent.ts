import { secureStorage } from '@/lib/storage';

/**
 * The account texts a student agrees to before Google creates their account (same wording and
 * version as the web, `HESAP_METNI_SURUMU` in frontend/src/lib/consent.ts): "Hizmet Şartları'nı
 * okudum ve kabul ediyorum" and "aydınlatma metnini okudum ve anladım" (KVKK decision
 * 2026/347). The version goes to the backend with the sign-in, which stores it with its own time.
 *
 * Bump it together with the web whenever either text changes.
 */
export const HESAP_METNI_SURUMU = '2026-12-15';

const KEY = 'keta-hesap-onayi';
const YIL_MS = 365 * 24 * 60 * 60 * 1000;

/** Whether this device already agreed to the current version (asked again after a year). */
export async function hasAccountConsent(): Promise<boolean> {
	try {
		const saved = JSON.parse((await secureStorage.getItem(KEY)) ?? 'null') as {
			surum?: unknown;
			tarih?: unknown;
		} | null;
		if (saved?.surum !== HESAP_METNI_SURUMU || typeof saved.tarih !== 'string') return false;
		const age = Date.now() - Date.parse(saved.tarih);
		return age >= 0 && age < YIL_MS;
	} catch {
		return false;
	}
}

export async function saveAccountConsent(): Promise<void> {
	try {
		await secureStorage.setItem(
			KEY,
			JSON.stringify({ surum: HESAP_METNI_SURUMU, tarih: new Date().toISOString() }),
		);
	} catch {
		// Not remembered on this device; the backend still records it with the sign-in.
	}
}
