/**
 * An estimate of YKS scores (TYT, SAY, EA, SÖZ, DİL) from nets, using ÖSYM's published method
 * and the previous year's published statistics.
 *
 * ÖSYM's method: each test's ham puan (doğru − yanlış ÷ 4) becomes a standard score with mean 50 and
 * standard deviation 10, computed from the final-year secondary school candidates of that year. The
 * weighted sum of standard scores is rescaled so that its lowest value is 100 and its highest 500.
 * The test weights below are ÖSYM's (TYT puanı: Türkçe 33, Sosyal 17, Temel Matematik 33, Fen 17;
 * SAY/EA/SÖZ/DİL: TYT 40 plus the AYT or YDT tests' 60). TYT's 40 inside the other score types is
 * split in the same 33/17/33/17 ratio.
 *
 * Because a standard score is linear in the ham puan, the whole score is linear in the nets:
 * puan ≈ 100 + 400 × Σ(wᵢ·netᵢ/σᵢ) ÷ Σ(wᵢ·soruᵢ/σᵢ), taking the lowest weighted sum as an all-zero
 * paper and the highest as a full paper. σᵢ are ÖSYM's 2026-YKS standard deviations for final-year
 * candidates (2026 YKS Sayısal Bilgiler). Checked against ÖSYM's 2026 cumulative score distribution,
 * a paper at the published averages lands near the median score of every type. It is still an
 * estimate: the real scale depends on the next exam's results.
 */

import type { YksTest } from './yks';

export const YKS_VERI_YILI = 2026;

export type PuanTuru = 'TYT' | 'SAY' | 'EA' | 'SÖZ' | 'DİL';

export const PUAN_TURLERI: readonly PuanTuru[] = ['TYT', 'SAY', 'EA', 'SÖZ', 'DİL'];

export const PUAN_TURU_ADI: Record<PuanTuru, string> = {
	TYT: 'TYT puanı',
	SAY: 'Sayısal (SAY)',
	EA: 'Eşit ağırlık (EA)',
	SÖZ: 'Sözel (SÖZ)',
	DİL: 'Dil (DİL)',
};

/** A scored test: the ders id used by the input form, its question count and its 2026 standard deviation. */
interface PuanTesti {
	soru: number;
	ss: number;
}

/** ÖSYM 2026-YKS, final-year secondary school candidates: standard deviation of each test. */
export const PUAN_TESTLERI = {
	'tyt-turkce': { soru: 40, ss: 8.4 },
	'tyt-sosyal': { soru: 20, ss: 3.9 },
	'tyt-matematik': { soru: 40, ss: 8.0 },
	'tyt-fen': { soru: 20, ss: 5.3 },
	'ayt-edebiyat': { soru: 24, ss: 5.2 },
	'ayt-tarih1': { soru: 10, ss: 2.7 },
	'ayt-cografya1': { soru: 6, ss: 1.8 },
	'ayt-tarih2': { soru: 11, ss: 2.3 },
	'ayt-cografya2': { soru: 11, ss: 2.5 },
	'ayt-felsefe': { soru: 12, ss: 2.1 },
	'ayt-din': { soru: 6, ss: 2.2 },
	'ayt-matematik': { soru: 40, ss: 9.1 },
	'ayt-fizik': { soru: 14, ss: 3.7 },
	'ayt-kimya': { soru: 13, ss: 3.7 },
	'ayt-biyoloji': { soru: 13, ss: 3.6 },
	ydt: { soru: 80, ss: 21.7 },
} as const satisfies Record<string, PuanTesti>;

export type PuanTestiId = keyof typeof PUAN_TESTLERI;

const TYT_ICINDE: Partial<Record<PuanTestiId, number>> = {
	'tyt-turkce': 33,
	'tyt-sosyal': 17,
	'tyt-matematik': 33,
	'tyt-fen': 17,
};

/** TYT's 40 inside the AYT/YDT score types, split in the TYT puanı's ratio. */
const TYT_40: Partial<Record<PuanTestiId, number>> = Object.fromEntries(
	Object.entries(TYT_ICINDE).map(([id, w]) => [id, (w * 40) / 100]),
);

/** ÖSYM's test weights (%) for each score type. */
export const AGIRLIKLAR: Record<PuanTuru, Partial<Record<PuanTestiId, number>>> = {
	TYT: TYT_ICINDE,
	SAY: {
		...TYT_40,
		'ayt-matematik': 30,
		'ayt-fizik': 10,
		'ayt-kimya': 10,
		'ayt-biyoloji': 10,
	},
	EA: {
		...TYT_40,
		'ayt-matematik': 30,
		'ayt-edebiyat': 18,
		'ayt-tarih1': 7,
		'ayt-cografya1': 5,
	},
	SÖZ: {
		...TYT_40,
		'ayt-edebiyat': 18,
		'ayt-tarih1': 7,
		'ayt-cografya1': 5,
		'ayt-tarih2': 8,
		'ayt-cografya2': 8,
		'ayt-felsefe': 9,
		'ayt-din': 5,
	},
	DİL: { ...TYT_40, ydt: 60 },
};

/** The AYT/YDT tests whose ham puan must reach 0,5 in at least one for the score type to be computed. */
const ILGILI_TESTLER: Record<Exclude<PuanTuru, 'TYT'>, readonly PuanTestiId[]> = {
	SAY: ['ayt-matematik', 'ayt-fizik', 'ayt-kimya', 'ayt-biyoloji'],
	EA: ['ayt-matematik', 'ayt-edebiyat', 'ayt-tarih1', 'ayt-cografya1'],
	SÖZ: [
		'ayt-edebiyat',
		'ayt-tarih1',
		'ayt-cografya1',
		'ayt-tarih2',
		'ayt-cografya2',
		'ayt-felsefe',
		'ayt-din',
	],
	DİL: ['ydt'],
};

/** Per point of net, how many score points each test adds to a score type. */
export function netBasinaPuanlar(tur: PuanTuru): Partial<Record<PuanTestiId, number>> {
	const agirlik = AGIRLIKLAR[tur];
	const ids = Object.keys(agirlik) as PuanTestiId[];
	const payda = ids.reduce(
		(acc, id) => acc + ((agirlik[id] ?? 0) * PUAN_TESTLERI[id].soru) / PUAN_TESTLERI[id].ss,
		0,
	);
	return Object.fromEntries(
		ids.map((id) => [id, (400 * (agirlik[id] ?? 0)) / PUAN_TESTLERI[id].ss / payda]),
	);
}

export type Netler = Partial<Record<PuanTestiId, number>>;

export interface PuanSonucu {
	tur: PuanTuru;
	/** null when ÖSYM would not compute this score type for these nets. */
	puan: number | null;
}

export function tytHesaplanir(netler: Netler): boolean {
	return (netler['tyt-turkce'] ?? 0) >= 0.5 || (netler['tyt-matematik'] ?? 0) >= 0.5;
}

export function yksPuani(tur: PuanTuru, netler: Netler): PuanSonucu {
	if (!tytHesaplanir(netler)) return { tur, puan: null };
	if (tur !== 'TYT' && !ILGILI_TESTLER[tur].some((id) => (netler[id] ?? 0) >= 0.5)) {
		return { tur, puan: null };
	}
	const katsayilar = netBasinaPuanlar(tur);
	let puan = 100;
	for (const [id, k] of Object.entries(katsayilar) as [PuanTestiId, number][]) {
		puan += k * (netler[id] ?? 0);
	}
	return { tur, puan: Math.min(500, Math.max(100, puan)) };
}

/**
 * ÖSYM 2026-YKS: number of candidates at or above each sınav puanı (OBP not added), from
 * "2026–YKS Sınav Puanlarının Yığınsal Dağılımı".
 */
const DAGILIM_PUANLARI = [
	500, 480, 460, 440, 420, 400, 380, 360, 340, 320, 300, 280, 260, 240, 220, 200, 180, 160, 140,
	120, 100,
] as const;

const DAGILIM: Record<PuanTuru, readonly number[]> = {
	TYT: [
		5, 822, 5524, 17050, 37770, 67394, 106404, 155008, 218156, 302758, 417935, 577094, 787244,
		1045340, 1332391, 1630698, 1914717, 2125244, 2184873, 2187723, 2187743,
	],
	SAY: [
		1, 1453, 8786, 22370, 39624, 58728, 78806, 100553, 125045, 153304, 187034, 228643, 279885,
		344536, 430074, 549793, 721488, 923753, 1078515, 1134006, 1135718,
	],
	SÖZ: [
		1, 10, 74, 214, 560, 1418, 3936, 10259, 23653, 47292, 86560, 148959, 238848, 360487, 515916,
		699304, 873860, 998826, 1065157, 1084720, 1085698,
	],
	EA: [
		1, 52, 307, 874, 2097, 4545, 9486, 23452, 50608, 89520, 140784, 210499, 308127, 440752, 615366,
		832251, 1069239, 1272506, 1391240, 1420558, 1421290,
	],
	DİL: [
		5, 118, 628, 1795, 3632, 6683, 11576, 18265, 26469, 35020, 43883, 52590, 61992, 72025, 82982,
		94735, 107579, 120099, 128950, 132443, 132826,
	],
};

export interface SiraTahmini {
	/** Candidates who scored this or more in 2026. */
	ustunde: number;
	/** Candidates with a score of this type in 2026. */
	toplam: number;
}

/** Roughly how many 2026 candidates scored at or above this score, by linear interpolation. */
export function siraTahmini(tur: PuanTuru, puan: number): SiraTahmini {
	const sayilar = DAGILIM[tur];
	const toplam = sayilar.at(-1) ?? 0;
	if (puan >= DAGILIM_PUANLARI[0]) return { ustunde: Math.max(1, sayilar[0]), toplam };
	for (let i = 1; i < DAGILIM_PUANLARI.length; i++) {
		const alt = DAGILIM_PUANLARI[i];
		if (puan >= alt) {
			const ust = DAGILIM_PUANLARI[i - 1];
			const oran = (puan - alt) / (ust - alt);
			const ustunde = sayilar[i] + (sayilar[i - 1] - sayilar[i]) * oran;
			return { ustunde: Math.max(1, Math.round(ustunde)), toplam };
		}
	}
	return { ustunde: toplam, toplam };
}

/** A rank rounded for display: an estimate should not look exact. */
export function yuvarlakSira(n: number): number {
	if (n < 1000) return Math.max(1, Math.round(n / 10) * 10);
	if (n < 100000) return Math.round(n / 100) * 100;
	return Math.round(n / 1000) * 1000;
}

/** Sums the input form's ders nets into ÖSYM's scored tests. */
export function puanNetleri(dersNet: Record<string, number>, testler: readonly YksTest[]): Netler {
	const netler: Netler = {};
	for (const test of testler) {
		const testId = test.id as PuanTestiId;
		if (testId in PUAN_TESTLERI) {
			netler[testId] = test.dersler.reduce((acc, d) => acc + (dersNet[d.id] ?? 0), 0);
			continue;
		}
		for (const ders of test.dersler) {
			if (ders.id in PUAN_TESTLERI) netler[ders.id as PuanTestiId] = dersNet[ders.id] ?? 0;
		}
	}
	return netler;
}

/** The score shown first: the best AYT/YDT score type the student has, otherwise TYT. */
export function enIyiPuan(puanlar: Record<PuanTuru, number | null>): PuanSonucu {
	let enIyi: PuanSonucu = { tur: 'TYT', puan: puanlar.TYT };
	for (const tur of PUAN_TURLERI) {
		const puan = puanlar[tur];
		if (tur === 'TYT' || puan === null) continue;
		if (enIyi.tur === 'TYT' || enIyi.puan === null || puan > enIyi.puan) enIyi = { tur, puan };
	}
	return enIyi;
}
