import { create } from 'zustand';
import { applyAnalyticsConsent, isAnalyticsAvailable } from '@/lib/analytics';
import { secureStorage } from '@/lib/storage';

/**
 * The student's choice about app analytics (KVKK cookie guide: off until allowed, as easy
 * to withdraw as to give). Asked again after a year, or when this text version changes:
 * bump it whenever the prompt or the analytics part of "Cihazda Saklananlar" changes.
 */
export const ANALITIK_METNI_SURUMU = '2026-12';

const KEY = 'keta-analitik-tercihi';
const YIL_MS = 365 * 24 * 60 * 60 * 1000;

type Saved = { analitik: boolean; tarih: string; surum: string };

async function read(): Promise<boolean | null> {
	try {
		const saved = JSON.parse((await secureStorage.getItem(KEY)) ?? 'null') as Saved | null;
		if (!saved || saved.surum !== ANALITIK_METNI_SURUMU || typeof saved.analitik !== 'boolean') {
			return null;
		}
		const age = Date.now() - Date.parse(saved.tarih);
		return age >= 0 && age < YIL_MS ? saved.analitik : null;
	} catch {
		return null;
	}
}

interface AnalyticsConsentState {
	/** undefined: not read yet; null: not asked yet (or expired); else the choice. */
	choice: boolean | null | undefined;
	load: () => Promise<void>;
	choose: (allow: boolean) => Promise<void>;
}

export const useAnalyticsConsent = create<AnalyticsConsentState>((set) => ({
	choice: undefined,
	load: async () => {
		if (!isAnalyticsAvailable()) {
			set({ choice: null });
			return;
		}
		const choice = await read();
		set({ choice });
		// Firebase keeps the last setting natively; re-apply so both always agree.
		await applyAnalyticsConsent(choice === true);
	},
	choose: async (allow) => {
		set({ choice: allow });
		try {
			await secureStorage.setItem(
				KEY,
				JSON.stringify({
					analitik: allow,
					tarih: new Date().toISOString(),
					surum: ANALITIK_METNI_SURUMU,
				} satisfies Saved),
			);
		} catch {
			// Not remembered; the prompt comes back next launch.
		}
		await applyAnalyticsConsent(allow);
	},
}));
