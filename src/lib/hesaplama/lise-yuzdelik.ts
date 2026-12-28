/**
 * LGS lise tahmini: compares a student's yüzdelik dilim with the lowest yüzdelik each school
 * placed at last year. MEB publishes no national score→yüzdelik table, so the tool works from the
 * yüzdelik itself, and the cut-offs come from each province's official tercih rehberi.
 *
 * A school's "en düşük yüzdelik" is the yüzdelik of the last student it placed. A smaller number is
 * a better result, so a student whose yüzdelik is at or below a school's figure was inside last
 * year's line.
 */
import { turkceKarsilastir } from './bicim';
import { ISTANBUL } from './lise-verisi/istanbul';
import { KOCAELI } from './lise-verisi/kocaeli';

export type LiseTuru = 'fen' | 'sosyal' | 'anadolu' | 'mesleki' | 'imam-hatip';

export const LISE_TURU_ADI: Record<LiseTuru, string> = {
	fen: 'Fen lisesi',
	sosyal: 'Sosyal bilimler lisesi',
	anadolu: 'Anadolu lisesi',
	mesleki: 'Mesleki ve teknik Anadolu lisesi',
	'imam-hatip': 'Anadolu imam hatip lisesi',
};

export const LISE_TURLERI = Object.keys(LISE_TURU_ADI) as LiseTuru[];

export interface LiseProgrami {
	/** Unique within its province: the tercih kodu where the source gives one. */
	kod: number;
	ilce: string;
	ad: string;
	tur: LiseTuru;
	/** Field or programme, for vocational and imam hatip schools. */
	alan?: string;
	hazirlik: boolean;
	pansiyon: boolean;
	dil: string;
	/** null when the source gives no quota. */
	kontenjan: number | null;
	/** Last year's lowest placed yüzdelik (Türkiye geneli); null when the programme has no figure. */
	yuzdelik: number | null;
}

export interface IlVerisi {
	slug: string;
	ad: string;
	/** The year the yüzdelik figures belong to. */
	yil: number;
	kaynak: string;
	kaynakUrl: string;
	programlar: readonly LiseProgrami[];
}

export const ILLER: readonly IlVerisi[] = [
	{
		slug: 'istanbul',
		ad: 'İstanbul',
		yil: 2025,
		kaynak: 'İstanbul İl Millî Eğitim Müdürlüğü, Bilinçli Tercih: İstanbul LGS Taban Puanları',
		kaynakUrl: 'https://istanbul.meb.gov.tr/meslek/lgs-istanbul.php',
		programlar: ISTANBUL,
	},
	{
		slug: 'kocaeli',
		ad: 'Kocaeli',
		yil: 2025,
		kaynak: 'Kocaeli İl Millî Eğitim Müdürlüğü, LGS Tercih Rehberi 2026',
		kaynakUrl:
			'https://kocaeli.meb.gov.tr/meb_iys_dosyalar/2026_07/6a54f6b0831cc796328704_KOCAEL%C4%B0_LGS_TERC%C4%B0H_REHBER%C4%B0_2026.pdf',
		programlar: KOCAELI,
	},
];

/** Programmes whose line was this much better than the student's yüzdelik still count as "close". */
export const YAKIN_ORANI = 0.8;

export interface LiseSonucu {
	/** Last year's line was at or beyond the student's yüzdelik; closest to the line first. */
	icinde: LiseProgrami[];
	/** Last year's line was a little better than the student's yüzdelik; closest first. */
	yakin: LiseProgrami[];
	/** No figure for last year, e.g. a programme taking students for the first time. */
	verisiz: LiseProgrami[];
}

export interface LiseFiltresi {
	turler: readonly LiseTuru[];
	ilce: string | null;
	pansiyon: boolean;
}

export function filtrele(
	programlar: readonly LiseProgrami[],
	filtre: LiseFiltresi,
): LiseProgrami[] {
	return programlar.filter(
		(p) =>
			filtre.turler.includes(p.tur) &&
			(filtre.ilce === null || p.ilce === filtre.ilce) &&
			(!filtre.pansiyon || p.pansiyon),
	);
}

export function liseleriAyir(programlar: readonly LiseProgrami[], yuzdelik: number): LiseSonucu {
	const icinde: LiseProgrami[] = [];
	const yakin: LiseProgrami[] = [];
	const verisiz: LiseProgrami[] = [];
	for (const program of programlar) {
		if (program.yuzdelik === null) verisiz.push(program);
		else if (program.yuzdelik >= yuzdelik) icinde.push(program);
		else if (program.yuzdelik >= yuzdelik * YAKIN_ORANI) yakin.push(program);
	}
	icinde.sort((a, b) => (a.yuzdelik ?? 0) - (b.yuzdelik ?? 0));
	yakin.sort((a, b) => (b.yuzdelik ?? 0) - (a.yuzdelik ?? 0));
	return { icinde, yakin, verisiz };
}

export function ilceler(programlar: readonly LiseProgrami[]): string[] {
	return [...new Set(programlar.map((p) => p.ilce))].sort(turkceKarsilastir);
}
