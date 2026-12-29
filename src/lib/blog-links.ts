import type { ApiBlog } from '@/lib/api';
import type { DenemeSummary } from '@/lib/deneme';
import {
	type AracSlug,
	aracPath,
	DENEMELER_HREF,
	getArac,
	HESAPLAMA_BASE_PATH,
} from '@/lib/hesaplama/araclar';
import { dersPath, parseYazili, sinifPath, trSlug, YAZILI_BASE_PATH } from '@/lib/yazili';

/**
 * The calculator, exam and written-exam page that fit a blog post, for the block under it.
 *
 * The website's frontend/src/lib/blog-links.ts. Read from the post's address and title, so every post gets its links, the ones written later
 * included, with no field to fill in. Exams and written-exam pages come from what is published:
 * a hidden exam is never linked. Where nothing fits, the link goes to the full list.
 */

export interface BlogLink {
	tur: 'hesaplama' | 'deneme' | 'yazili';
	etiket: string;
	baslik: string;
	aciklama: string;
	href: string;
}

interface Konu {
	arac: AracSlug | null;
	/** The grade whose exams fit: 8 for LGS, 12 for YKS. */
	sinif: number | null;
	lgs: boolean;
}

/** Whole words of a slug: 'ayt' is in 'ayt-fizik', not in 'hayti'. */
const YAZILI = /(?:^|-)(?:yazili|yazililar|yazilisi)(?:-|$)/;
const LGS = /(?:^|-)(?:lgs|8-sinif)(?:-|$)/;
const YKS = /(?:^|-)(?:yks|tyt|ayt|obp|taban|bolumu|bolumleri)(?:-|$)/;
const SINIF = /(?:^|-)(1[0-2]|[5-9])-sinif(?:-|$)/;
const DERS = /(?:^|-)(matematik|geometri|fizik|kimya|biyoloji|fen)/;

const DERS_SLUG: Record<string, string> = { geometri: 'matematik', fen: 'fen-bilimleri' };

function lgsAraci(metin: string): AracSlug {
	if (/yuzdelik|tercih|hangi-lise/.test(metin)) return 'lgs-lise-tahmini';
	return metin.includes('puan') ? 'lgs-puan-hesaplama' : 'lgs-net-hesaplama';
}

function yksAraci(metin: string): AracSlug {
	if (/(?:^|-)obp|diploma/.test(metin)) return 'obp-hesaplama';
	return /puan|siralama|tercih|bolum|basvuru/.test(metin)
		? 'yks-puan-hesaplama'
		: 'yks-net-hesaplama';
}

function konuBul(metin: string, sayfa: string): Konu {
	const sinif = Number(SINIF.exec(metin)?.[1]) || null;
	if (/takdir|tesekkur|karne/.test(metin)) {
		return { arac: 'takdir-tesekkur-hesaplama', sinif, lgs: false };
	}
	if (YAZILI.test(metin) || metin.includes('ortalama')) {
		return { arac: 'ders-ortalamasi-hesaplama', sinif, lgs: false };
	}
	if (LGS.test(metin)) return { arac: lgsAraci(metin), sinif: 8, lgs: true };
	if (YKS.test(metin) || sayfa === 'yuksekogretim-kurumlari-sinavi') {
		return { arac: yksAraci(metin), sinif: sinif ?? 12, lgs: false };
	}
	return { arac: null, sinif, lgs: false };
}

function hesaplamaLink(slug: AracSlug | null): BlogLink {
	const arac = slug && getArac(slug);
	return {
		tur: 'hesaplama',
		etiket: 'Hesapla',
		baslik: arac ? arac.ad : 'Hesaplama araçları',
		aciklama: arac ? arac.ozet : 'LGS ve YKS puanı, net, OBP, takdir teşekkür ve ders ortalaması.',
		href: slug ? aracPath(slug) : HESAPLAMA_BASE_PATH,
	};
}

const LISTE: BlogLink = {
	tur: 'deneme',
	etiket: 'Deneme çöz',
	baslik: 'Ücretsiz deneme sınavları',
	aciklama: 'Sınıfını ve dersini seç, çöz, netin hemen çıksın. Kayıt gerekmez.',
	href: DENEMELER_HREF,
};

function denemeLink(konu: Konu, ders: string | null, denemeler: DenemeSummary[]): BlogLink {
	const uygun =
		(konu.lgs &&
			denemeler.find(
				(d) => d.sinavTuru === 'LGS' && (!ders || (d.ders && trSlug(d.ders.title) === ders)),
			)) ||
		(ders &&
			denemeler.find((d) => {
				const yazili = parseYazili(d);
				if (!yazili) return false;
				return yazili.sinif === konu.sinif && yazili.dersSlug === ders;
			}));
	if (!uygun) return LISTE;
	return {
		...LISTE,
		baslik: uygun.baslik,
		aciklama: `${uygun.soruSayisi} soru, ${uygun.sureDakika} dakika. Netin hemen çıkar, kayıt gerekmez.`,
		href: `${DENEMELER_HREF}/${uygun.slug}`,
	};
}

function yaziliLink(konu: Konu, ders: string | null, denemeler: DenemeSummary[]): BlogLink {
	const sinifin = denemeler
		.flatMap((d) => parseYazili(d) ?? [])
		.filter((yazili) => yazili.sinif === konu.sinif);
	const dersin = sinifin.find((y) => y.dersSlug === ders);
	const link: BlogLink = {
		tur: 'yazili',
		etiket: 'Yazılıya hazırlan',
		baslik: 'Yazılı soruları',
		aciklama: '5–12. sınıf yazılılarına konu konu hazırlan, soruları online çöz.',
		href: YAZILI_BASE_PATH,
	};
	if (dersin) {
		return {
			...link,
			baslik: `${dersin.sinif}. sınıf ${dersin.ders.toLocaleLowerCase('tr')} yazılı soruları`,
			aciklama: 'Yazılını seç, hangi konudan kaç soru sorulduğunu gör, online çöz.',
			href: dersPath(dersin),
		};
	}
	if (sinifin.length) {
		return {
			...link,
			baslik: `${konu.sinif}. sınıf yazılı soruları`,
			aciklama: 'Dersini ve yazılını seç, soruları online çöz.',
			href: sinifPath(sinifin[0].sinif),
		};
	}
	return link;
}

export function blogLinks(
	blog: Pick<ApiBlog, 'slug' | 'title'>,
	sayfa: string,
	denemeler: DenemeSummary[],
): BlogLink[] {
	const metin = `${blog.slug}-${trSlug(blog.title)}`;
	const konu = konuBul(metin, sayfa);
	const bulunan = DERS.exec(metin)?.[1];
	const ders = bulunan ? (DERS_SLUG[bulunan] ?? bulunan) : null;
	return [
		hesaplamaLink(konu.arac),
		denemeLink(konu, ders, denemeler),
		yaziliLink(konu, ders, denemeler),
	];
}
