/**
 * LGS (Merkezî Sınav) net and score estimate.
 *
 * MEB's method (2026 Başvuru ve Uygulama Kılavuzu, section 11):
 * - net (ham puan) = doğru − yanlış ÷ 3
 * - standart puan SP = 10 × (net − test ortalaması) ÷ standart sapma + 50
 * - ağırlıklı standart puan = SP × katsayı (Türkçe, Matematik, Fen 4; the others 1), summed
 * - MSP = 100 + 400 × (TASP − en düşük TASP) ÷ (en yüksek TASP − en düşük TASP)
 *
 * The test means and standard deviations are only known after the exam, so the score here is an
 * estimate. Each test's standard deviation is estimated from MEB's 2026 Merkezî Sınav Raporu
 * (Table 8: average item difficulty and reliability) with the KR-20 relation
 * σ² = n·p·(1−p) ÷ (1 − r·(n−1)/n). Taking the highest TASP as all answers correct (MEB reported
 * 452 full scores in 2026) and the lowest as all answers wrong, the means cancel out and
 * MSP = 200 + 300 × Σ(katsayı·net/σ) ÷ Σ(katsayı·soru/σ).
 */

export type LgsDersId = 'turkce' | 'inkilap' | 'din' | 'ingilizce' | 'matematik' | 'fen';

export interface LgsDers {
	id: LgsDersId;
	ad: string;
	kisaAd: string;
	soru: number;
	katsayi: number;
	oturum: 'Sözel' | 'Sayısal';
	/** Average item difficulty (share of correct answers), MEB 2026 report, Table 8. */
	gucluk: number;
	/** Test reliability (KR-20), MEB 2026 report, Table 8. */
	guvenirlik: number;
}

export const LGS_DERSLER: readonly LgsDers[] = [
	{
		id: 'turkce',
		ad: 'Türkçe',
		kisaAd: 'Türkçe',
		soru: 20,
		katsayi: 4,
		oturum: 'Sözel',
		gucluk: 0.47,
		guvenirlik: 0.82,
	},
	{
		id: 'inkilap',
		ad: 'T.C. İnkılap Tarihi ve Atatürkçülük',
		kisaAd: 'İnkılap Tarihi',
		soru: 10,
		katsayi: 1,
		oturum: 'Sözel',
		gucluk: 0.53,
		guvenirlik: 0.81,
	},
	{
		id: 'din',
		ad: 'Din Kültürü ve Ahlak Bilgisi',
		kisaAd: 'Din Kültürü',
		soru: 10,
		katsayi: 1,
		oturum: 'Sözel',
		gucluk: 0.63,
		guvenirlik: 0.72,
	},
	{
		id: 'ingilizce',
		ad: 'Yabancı Dil',
		kisaAd: 'Yabancı Dil',
		soru: 10,
		katsayi: 1,
		oturum: 'Sözel',
		gucluk: 0.44,
		guvenirlik: 0.88,
	},
	{
		id: 'matematik',
		ad: 'Matematik',
		kisaAd: 'Matematik',
		soru: 20,
		katsayi: 4,
		oturum: 'Sayısal',
		gucluk: 0.28,
		guvenirlik: 0.86,
	},
	{
		id: 'fen',
		ad: 'Fen Bilimleri',
		kisaAd: 'Fen Bilimleri',
		soru: 20,
		katsayi: 4,
		oturum: 'Sayısal',
		gucluk: 0.45,
		guvenirlik: 0.87,
	},
];

export const LGS_TOPLAM_SORU = LGS_DERSLER.reduce((sum, ders) => sum + ders.soru, 0);

/** Three wrong answers cancel one right answer. */
export const LGS_YANLIS_BOLEN = 3;

export interface DogruYanlis {
	dogru: number;
	yanlis: number;
}

/** Net for one test: doğru − yanlış ÷ bölen. */
export function net(cevap: DogruYanlis, bolen: number): number {
	return cevap.dogru - cevap.yanlis / bolen;
}

/** Estimated standard deviation of a test's scores, from its difficulty and reliability (KR-20). */
function tahminiSapma(ders: LgsDers): number {
	const n = ders.soru;
	const varyans = (n * ders.gucluk * (1 - ders.gucluk)) / (1 - (ders.guvenirlik * (n - 1)) / n);
	return Math.sqrt(varyans);
}

const AGIRLIK = Object.fromEntries(
	LGS_DERSLER.map((ders) => [ders.id, ders.katsayi / tahminiSapma(ders)]),
) as Record<LgsDersId, number>;

const TAM_AGIRLIK = LGS_DERSLER.reduce((sum, ders) => sum + AGIRLIK[ders.id] * ders.soru, 0);

/** How many MSP points one net in this test adds, in this estimate. */
export function netBasinaPuan(id: LgsDersId): number {
	return (300 * AGIRLIK[id]) / TAM_AGIRLIK;
}

export type LgsNetler = Record<LgsDersId, number>;

/** Estimated Merkezî Sınav Puanı (100–500) from the six nets. */
export function lgsPuani(netler: LgsNetler): number {
	const toplam = LGS_DERSLER.reduce((sum, ders) => sum + AGIRLIK[ders.id] * netler[ders.id], 0);
	return Math.min(500, Math.max(100, 200 + (300 * toplam) / TAM_AGIRLIK));
}

/** Weighted net, as students often quote it: katsayı × net, summed (max 270). */
export function agirlikliNet(netler: LgsNetler): number {
	return LGS_DERSLER.reduce((sum, ders) => sum + ders.katsayi * netler[ders.id], 0);
}
