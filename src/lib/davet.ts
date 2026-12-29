import { secureStorage } from '@/lib/storage';

/** Invitations: the code of /davet/<kod> waits on this device until the visitor signs up. */
const KEY = 'keta-davet';
const KEEP_MS = 30 * 24 * 60 * 60 * 1000;

/** The code if it looks like one, else null. */
export function davetKodu(value: unknown): string | null {
	return typeof value === 'string' && /^[a-z2-9]{8}$/.test(value) ? value : null;
}

export async function saveDavet(kod: string) {
	try {
		await secureStorage.setItem(KEY, JSON.stringify({ kod, tarih: Date.now() }));
	} catch {
		// Without storage the sign-up simply is not counted as an invitation.
	}
}

export async function readDavet(): Promise<string | null> {
	try {
		const value = JSON.parse((await secureStorage.getItem(KEY)) ?? 'null');
		return value && Date.now() - value.tarih < KEEP_MS ? davetKodu(value.kod) : null;
	} catch {
		return null;
	}
}

export async function clearDavet() {
	try {
		await secureStorage.removeItem(KEY);
	} catch {
		// Nothing to clear.
	}
}
