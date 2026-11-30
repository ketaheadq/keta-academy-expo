import { cachedRequest } from '@/lib/request-cache';
import { STRAPI_URL, type StrapiBlock } from '@/lib/strapi';

/** Free mock exams ("deneme sınavları"): types and API calls. */

export type Media = { url: string; alt: string; width?: number; height?: number } | null;

export type DenemeSummary = {
	documentId: string;
	baslik: string;
	slug: string;
	aciklama: string;
	sinavTuru: 'LGS' | 'TYT' | 'AYT' | 'Okul';
	sinif: { title: string; slug: string } | null;
	ders: { title: string; slug: string } | null;
	konular: { ad: string; slug: string }[];
	sureDakika: number;
	soruSayisi: number;
	oneCikan: boolean;
	cozenSayisi: number | null;
	SEO: {
		metaTitle: string;
		metaDescription: string;
		keywords: string | null;
		metaImage: Media;
	} | null;
	publishedAt: string;
};

export type Soru = {
	no: number;
	metin: StrapiBlock[];
	gorsel: Media;
	secenekler: { harf: string; metin: string; gorsel: Media }[];
};

export type DenemeDetail = DenemeSummary & { sorular: Soru[] };

export type SonucOzeti = {
	sonucAnahtari: string;
	dogru: number;
	yanlis: number;
	bos: number;
	net: number;
	soruSayisi: number;
	konular: string[];
};

export type Yakinlik = 'Veli' | 'Ogrenci' | 'Diger';

/** What the parent-number page needs; the report itself is a PDF (`/rapor/<key>`). */
export type RaporOzeti = {
	hazir: boolean;
	ad: string;
	yakinlik: Yakinlik;
	denemeBaslik: string;
	veliNumarasiIstenir: boolean;
};

export const SINAV_TURU_LABEL: Record<DenemeSummary['sinavTuru'], string> = {
	LGS: 'LGS',
	TYT: 'TYT',
	AYT: 'AYT',
	Okul: 'Okul sınavı',
};

/** Deneme media URLs may be relative (`/uploads/...`). */
export function resolveMedia(media: Media): Media {
	if (!media?.url) return media;
	if (/^https?:\/\//.test(media.url)) return media;
	return { ...media, url: `${STRAPI_URL}${media.url}` };
}

export function getDenemeler(): Promise<DenemeSummary[]> {
	return cachedRequest('deneme:list', requestDenemeler);
}

async function requestDenemeler(): Promise<DenemeSummary[]> {
	const response = await fetch(`${STRAPI_URL}/api/denemeler`, {
		headers: { 'Content-Type': 'application/json' },
	});
	if (!response.ok) throw new Error(`Denemeler yüklenemedi (${response.status})`);
	const json = await response.json();
	return json.data ?? [];
}

export function getDeneme(slug: string): Promise<DenemeDetail | null> {
	return cachedRequest(`deneme:detail:${slug}`, () => requestDeneme(slug));
}

async function requestDeneme(slug: string): Promise<DenemeDetail | null> {
	const response = await fetch(`${STRAPI_URL}/api/denemeler/${encodeURIComponent(slug)}`, {
		headers: { 'Content-Type': 'application/json' },
	});
	if (response.status === 404) return null;
	if (!response.ok) throw new Error(`Deneme yüklenemedi (${response.status})`);
	const json = await response.json();
	return json.data ?? null;
}

/** Lesson documentId → an exam covering one of its topics ("mini deneme" link). */
export async function getLessonExams(
	lessonDocumentIds: string[],
): Promise<Record<string, { baslik: string; slug: string }>> {
	if (!lessonDocumentIds.length) return {};
	try {
		const response = await fetch(
			`${STRAPI_URL}/api/denemeler/ders-eslesme?dersler=${lessonDocumentIds
				.map(encodeURIComponent)
				.join(',')}`,
			{ headers: { 'Content-Type': 'application/json' } },
		);
		if (!response.ok) return {};
		const json = await response.json();
		return json.data ?? {};
	} catch {
		return {};
	}
}

export class DenemeApiError extends Error {
	constructor(
		message: string,
		readonly status: number,
	) {
		super(message);
	}
}

async function post<T>(path: string, body: unknown): Promise<T> {
	const response = await fetch(`${STRAPI_URL}/api/${path}`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(body),
	});
	const json = await response.json().catch(() => null);
	if (!response.ok) {
		throw new DenemeApiError(
			json?.error?.message || 'Bir sorun oluştu, lütfen tekrar deneyin.',
			response.status,
		);
	}
	return json.data as T;
}

export function submitDeneme(
	slug: string,
	body: {
		cevaplar: Record<number, string | null>;
		oturumId: string;
		sureSaniye: number;
		kaynak: string;
		utm: Record<string, string> | null;
	},
) {
	return post<SonucOzeti>(`denemeler/${encodeURIComponent(slug)}/sonuc`, body);
}

export type RaporTalebiInput = {
	adSoyad: string;
	telefon: string;
	yakinlik: Yakinlik;
	raporIzni: boolean;
	aramaIzni: boolean;
	kaynak: string;
};

export function requestReport(sonucAnahtari: string, input: RaporTalebiInput) {
	return post<{ telefon: string; raporAnahtari: string }>('denemeler/rapor-talebi', {
		sonucAnahtari,
		...input,
	});
}

export function addParentNumber(raporAnahtari: string, input: Omit<RaporTalebiInput, 'yakinlik'>) {
	return post<{ telefon: string }>(`raporlar/${encodeURIComponent(raporAnahtari)}/veli`, input);
}

export async function getRaporOzeti(key: string): Promise<RaporOzeti | null> {
	const response = await fetch(`${STRAPI_URL}/api/raporlar/${encodeURIComponent(key)}`, {
		headers: { 'Content-Type': 'application/json' },
	});
	if (response.status === 404) return null;
	if (!response.ok) throw new Error(`Rapor yüklenemedi (${response.status})`);
	return (await response.json()).data;
}

/** Direct link to the generated PDF report; opened in the system browser. */
export function raporPdfUrl(key: string) {
	return `${STRAPI_URL}/api/raporlar/${encodeURIComponent(key)}/pdf`;
}

/** Every "why we ask for your number" bullet in the report request form. */
export const ANALIZ_MADDELERI = [
	'Yanlış ve boş bıraktığın her soru: doğru cevap, çözüm ve hocanın ipucu',
	'Konu konu başarı oranın',
	'Eksik konuların için izlemen gereken dersler',
	"Çağlar Hoca'nın yorumu ve bir haftalık çalışma planı",
];
