/**
 * YKS (TYT, AYT) nets and the Ortaöğretim Başarı Puanı.
 *
 * ÖSYM 2026-YKS: ham puan = doğru − yanlış ÷ 4. OBP = diploma notu × 5 (a diploma notu below 50
 * counts as 50, so OBP is 250–500). OBP × 0,12 is added to the placement scores; the coefficient
 * is halved for candidates placed through the previous year's YKS.
 */

export const YKS_YANLIS_BOLEN = 4;

export interface YksDers {
	id: string;
	ad: string;
	soru: number;
}

export interface YksTest {
	id: string;
	ad: string;
	dersler: readonly YksDers[];
}

export const TYT_TESTLERI: readonly YksTest[] = [
	{ id: 'tyt-turkce', ad: 'Türkçe', dersler: [{ id: 'tyt-turkce', ad: 'Türkçe', soru: 40 }] },
	{
		id: 'tyt-sosyal',
		ad: 'Sosyal Bilimler',
		dersler: [
			{ id: 'tyt-tarih', ad: 'Tarih', soru: 5 },
			{ id: 'tyt-cografya', ad: 'Coğrafya', soru: 5 },
			{ id: 'tyt-felsefe', ad: 'Felsefe', soru: 5 },
			{ id: 'tyt-din', ad: 'Din Kültürü / Ek Felsefe', soru: 5 },
		],
	},
	{
		id: 'tyt-matematik',
		ad: 'Temel Matematik',
		dersler: [{ id: 'tyt-matematik', ad: 'Temel Matematik', soru: 40 }],
	},
	{
		id: 'tyt-fen',
		ad: 'Fen Bilimleri',
		dersler: [
			{ id: 'tyt-fizik', ad: 'Fizik', soru: 7 },
			{ id: 'tyt-kimya', ad: 'Kimya', soru: 7 },
			{ id: 'tyt-biyoloji', ad: 'Biyoloji', soru: 6 },
		],
	},
];

export const AYT_TESTLERI: readonly YksTest[] = [
	{
		id: 'ayt-matematik',
		ad: 'Matematik',
		dersler: [{ id: 'ayt-matematik', ad: 'Matematik', soru: 40 }],
	},
	{
		id: 'ayt-fen',
		ad: 'Fen Bilimleri',
		dersler: [
			{ id: 'ayt-fizik', ad: 'Fizik', soru: 14 },
			{ id: 'ayt-kimya', ad: 'Kimya', soru: 13 },
			{ id: 'ayt-biyoloji', ad: 'Biyoloji', soru: 13 },
		],
	},
	{
		id: 'ayt-edebiyat-sosyal1',
		ad: 'Türk Dili ve Edebiyatı–Sosyal Bilimler-1',
		dersler: [
			{ id: 'ayt-edebiyat', ad: 'Türk Dili ve Edebiyatı', soru: 24 },
			{ id: 'ayt-tarih1', ad: 'Tarih-1', soru: 10 },
			{ id: 'ayt-cografya1', ad: 'Coğrafya-1', soru: 6 },
		],
	},
	{
		id: 'ayt-sosyal2',
		ad: 'Sosyal Bilimler-2',
		dersler: [
			{ id: 'ayt-tarih2', ad: 'Tarih-2', soru: 11 },
			{ id: 'ayt-cografya2', ad: 'Coğrafya-2', soru: 11 },
			{ id: 'ayt-felsefe', ad: 'Felsefe Grubu', soru: 12 },
			{ id: 'ayt-din', ad: 'Din Kültürü / Ek Felsefe', soru: 6 },
		],
	},
];

export const OBP_KATSAYI = 0.12;

export interface ObpSonucu {
	/** Diploma notu as ÖSYM counts it (at least 50, at most 100). */
	diplomaNotu: number;
	obp: number;
	katsayi: number;
	/** Points OBP adds to each placement score. */
	katki: number;
}

export function obpHesapla(diplomaNotu: number, oncekiYilYerlesti: boolean): ObpSonucu {
	const not = Math.min(100, Math.max(50, diplomaNotu));
	const obp = not * 5;
	const katsayi = oncekiYilYerlesti ? OBP_KATSAYI / 2 : OBP_KATSAYI;
	return { diplomaNotu: not, obp, katsayi, katki: obp * katsayi };
}
