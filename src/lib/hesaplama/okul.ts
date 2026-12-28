/**
 * School grade averages (MEB).
 *
 * - Yıl sonu başarı puanı / karne ortalaması: Σ(yıl sonu puanı × haftalık ders saati) ÷ Σ saat
 *   (Okul Öncesi Eğitim ve İlköğretim Kurumları Yönetmeliği md. 27–28; lise likewise).
 * - Ortaokul 6–8, dönem puanı: (proje ortalaması + ders etkinliklerine katılım ortalaması) ÷ 2,
 *   added to the two exam scores, divided by three (md. 27/2-a).
 * - Lise, dönem puanı: the arithmetic mean of exam, performance and project scores.
 * - Yıl sonu puanı: the mean of the two dönem puanları.
 * - Teşekkür belgesi 70,00–84,99, takdir belgesi 85,00 and above (ağırlıklı ortalama).
 */

export interface DersSatiri {
	saat: number;
	puan: number;
}

/** Weighted average of rows that have both an hour count and a score; null when none do. */
export function agirlikliOrtalama(satirlar: readonly DersSatiri[]): number | null {
	const gecerli = satirlar.filter(
		(satir) => Number.isFinite(satir.saat) && satir.saat > 0 && Number.isFinite(satir.puan),
	);
	const toplamSaat = gecerli.reduce((sum, satir) => sum + satir.saat, 0);
	if (toplamSaat === 0) return null;
	return gecerli.reduce((sum, satir) => sum + satir.saat * satir.puan, 0) / toplamSaat;
}

export type Belge = 'takdir' | 'tesekkur' | null;

export function belge(ortalama: number): Belge {
	if (ortalama >= 85) return 'takdir';
	if (ortalama >= 70) return 'tesekkur';
	return null;
}

export function ortalama(degerler: readonly number[]): number | null {
	const gecerli = degerler.filter(Number.isFinite);
	if (gecerli.length === 0) return null;
	return gecerli.reduce((sum, value) => sum + value, 0) / gecerli.length;
}

/** Ortaokul 6–8: ((proje ort. + etkinlik ort.) ÷ 2 + sınav ortalaması × 2) ÷ 3, as md. 27/2-a. */
export function ortaokulDonemPuani(input: {
	sinavlar: readonly number[];
	projeler: readonly number[];
	etkinlikler: readonly number[];
}): number | null {
	const sinavlar = input.sinavlar.filter(Number.isFinite);
	const proje = ortalama(input.projeler);
	const etkinlik = ortalama(input.etkinlikler);
	const digerleri = [proje, etkinlik].filter((v): v is number => v !== null);
	const diger = digerleri.length ? digerleri.reduce((a, b) => a + b, 0) / digerleri.length : null;
	const parcalar = [...sinavlar, ...(diger === null ? [] : [diger])];
	if (parcalar.length === 0) return null;
	return parcalar.reduce((a, b) => a + b, 0) / parcalar.length;
}

/** Lise: every exam, performance and project score counts once. */
export function liseDonemPuani(puanlar: readonly number[]): number | null {
	return ortalama(puanlar);
}

export type Kademe = 'ortaokul' | 'lise';

/** Lise: a year average of 50, or a second term of at least 70. Ortaokul: a year average of 50. */
export function dersGecildi(kademe: Kademe, yilSonu: number, ikinciDonem: number): boolean {
	return yilSonu >= 50 || (kademe === 'lise' && ikinciDonem >= 70);
}
