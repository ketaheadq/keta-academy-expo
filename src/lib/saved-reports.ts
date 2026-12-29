import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { useAsync } from '@/hooks/use-async';
import { getMyDenemeResults } from '@/lib/deneme';
import { secureStorage } from '@/lib/storage';
import { useJWT } from '@/stores/auth-store';

/**
 * Report links the student received on this device, so the home and exam screens can show them
 * again after the result screen is closed (the web's frontend/src/lib/saved-reports.ts). Kept on
 * the device only: no account needed, nothing sent anywhere. The server deletes reports after a
 * year, so older entries are dropped too.
 */
export type SavedReport = {
	raporKey: string;
	denemeSlug: string;
	denemeBaslik: string;
	net: number;
	soruSayisi: number;
	/** ISO date the report was requested. */
	tarih: string;
};

export type ShownReport = SavedReport & { hesapta: boolean };

const STORAGE_KEY = 'keta-deneme-raporlari';
// SecureStore may refuse values over 2 KB, so fewer than the web's ten (~250 bytes each).
const MAX_REPORTS = 6;
const MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;
const NO_REPORTS: SavedReport[] = [];

let reports: SavedReport[] = NO_REPORTS;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function publish(next: SavedReport[]) {
	reports = next;
	for (const listener of listeners) listener();
}

function isFresh(report: Partial<SavedReport> | null): report is SavedReport {
	return (
		typeof report?.raporKey === 'string' &&
		typeof report.denemeBaslik === 'string' &&
		typeof report.net === 'number' &&
		Date.parse(report.tarih ?? '') > Date.now() - MAX_AGE_MS
	);
}

function load() {
	loading ??= (async () => {
		try {
			const parsed = JSON.parse((await secureStorage.getItem(STORAGE_KEY)) ?? '[]');
			if (Array.isArray(parsed)) publish(parsed.filter(isFresh));
		} catch {
			// Damaged or unavailable storage: the list simply starts empty.
		}
	})();
	return loading;
}

async function store(next: SavedReport[]) {
	publish(next.slice(0, MAX_REPORTS));
	try {
		await secureStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
	} catch (error) {
		console.error('Failed to store the report link:', error);
	}
}

export async function saveReport(report: Omit<SavedReport, 'tarih'>) {
	await load();
	const rest = reports.filter((saved) => saved.raporKey !== report.raporKey);
	await store([{ ...report, tarih: new Date().toISOString() }, ...rest]);
}

export async function removeReport(raporKey: string) {
	await load();
	await store(reports.filter((saved) => saved.raporKey !== raporKey));
}

/** Forgets every report link kept on this device (the account that owned them was deleted). */
export async function clearSavedReports() {
	await load();
	await store([]);
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

/**
 * Reports to show, newest first: this device's own plus, for a signed-in member, the ones saved
 * to their account. The account's copy wins when both have the same report.
 */
export function useSavedReports(): ShownReport[] {
	const jwt = useJWT();
	const local = useSyncExternalStore(
		subscribe,
		() => reports,
		() => NO_REPORTS,
	);
	useEffect(() => {
		void load();
	}, []);

	const { data } = useAsync(async () => {
		if (!jwt) return null;
		// Offline or an expired session: the device's own list still shows.
		const results = await getMyDenemeResults(jwt).catch(() => []);
		return { jwt, results };
	}, [jwt]);

	return useMemo(() => {
		const account = data && data.jwt === jwt ? data.results : [];
		const fromAccount = account.flatMap((result): ShownReport[] =>
			result.rapor
				? [
						{
							raporKey: result.rapor.raporAnahtari,
							denemeSlug: result.denemeSlug ?? '',
							denemeBaslik: result.denemeBaslik,
							net: result.net,
							soruSayisi: result.soruSayisi,
							tarih: result.tarih,
							hesapta: true,
						},
					]
				: [],
		);
		const known = new Set(fromAccount.map((report) => report.raporKey));
		const fromDevice = local
			.filter((report) => !known.has(report.raporKey))
			.map((report) => ({ ...report, hesapta: false }));
		return [...fromAccount, ...fromDevice].sort(
			(a, b) => Date.parse(b.tarih) - Date.parse(a.tarih),
		);
	}, [data, jwt, local]);
}
