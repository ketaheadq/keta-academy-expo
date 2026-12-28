import { net } from './lgs';

/** "12,5" or "12.5" → 12.5; empty or invalid → NaN. */
export function sayiOku(value: string): number {
	const trimmed = value.trim().replace(',', '.');
	return trimmed === '' ? Number.NaN : Number(trimmed);
}

/** Empty counts as zero, for answer counts. */
export function adetOku(value: string): number {
	const parsed = sayiOku(value);
	return Number.isFinite(parsed) ? parsed : 0;
}

/** A grade or diploma score: 0–100. */
export function yuzlukMu(value: number): boolean {
	return Number.isFinite(value) && value >= 0 && value <= 100;
}

/** The valid 0–100 scores among the typed boxes; empty ones are left out. */
export function puanlariOku(values: readonly string[]): number[] {
	return values.map(sayiOku).filter(yuzlukMu);
}

/** Keeps only what a number box may hold: digits, and for decimals one "," or ".". */
export function sayiTemizle(value: string, ondalik: boolean): string {
	if (!ondalik) return value.replace(/\D/g, '');
	const temiz = value.replace(/[^\d.,]/g, '');
	const ayirac = temiz.search(/[.,]/);
	if (ayirac === -1) return temiz;
	return temiz.slice(0, ayirac + 1) + temiz.slice(ayirac + 1).replace(/[.,]/g, '');
}

export type CevapAlani = 'dogru' | 'yanlis';

/** What the student typed: correct and wrong counts per subject, as raw text. */
export type CevapGirdisi = Record<string, Record<CevapAlani, string>>;

/** Net per subject, and the subjects whose counts exceed their questions. */
export function dersNetleri(
	dersler: readonly { id: string; soru: number }[],
	girdi: CevapGirdisi,
	bolen: number,
) {
	const dersNet: Record<string, number> = {};
	const hatalar = new Set<string>();
	for (const ders of dersler) {
		const dogru = adetOku(girdi[ders.id]?.dogru ?? '');
		const yanlis = adetOku(girdi[ders.id]?.yanlis ?? '');
		if (dogru + yanlis > ders.soru) hatalar.add(ders.id);
		dersNet[ders.id] = net({ dogru, yanlis }, bolen);
	}
	return { dersNet, hatalar };
}
