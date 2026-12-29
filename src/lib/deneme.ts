import { API_URL, type ApiBlock } from '@/lib/api';
import { cachedRequest } from '@/lib/request-cache';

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
	metin: ApiBlock[];
	gorsel: Media;
	secenekler: { harf: string; metin: string; gorsel: Media }[];
};

/** A mistake in a question that was put right after the exam came out. */
export type Duzeltme = { tarih: string; soruNo: number | null; aciklama: string };

export type DenemeDetail = DenemeSummary & { sorular: Soru[]; duzeltmeler?: Duzeltme[] };

export type SonucOzeti = {
	sonucAnahtari: string;
	dogru: number;
	yanlis: number;
	bos: number;
	net: number;
	soruSayisi: number;
	konular: string[];
	/** Per question: the student's answer (null when blank) and the right one. */
	cevaplar?: { no: number; verilen: string | null; dogru: string }[];
	/** Success per topic. */
	konuSonuclari?: { slug: string; ad: string; toplam: number; dogru: number; oran: number }[];
	/** The written solutions, for the questions that have one. */
	cozumler?: { no: number; cozum: ApiBlock[] }[];
	/** YouTube solutions: one video for the whole exam and/or one per question. */
	videoCozumler?: { deneme: string | null; sorular: { no: number; url: string }[] };
	/** Points a member earned with this sitting. */
	puan?: number | null;
};

/** One exam a member solved while signed in, with its report. */
export type MyDenemeResult = {
	denemeBaslik: string;
	denemeSlug: string | null;
	dogru: number;
	yanlis: number;
	bos: number;
	net: number;
	soruSayisi: number;
	tarih: string;
	rapor: { raporAnahtari: string; hazir: boolean } | null;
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
	return { ...media, url: `${API_URL}${media.url}` };
}

export function getDenemeler(): Promise<DenemeSummary[]> {
	return cachedRequest('deneme:list', requestDenemeler);
}

async function requestDenemeler(): Promise<DenemeSummary[]> {
	const response = await fetch(`${API_URL}/api/denemeler`, {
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
	const response = await fetch(`${API_URL}/api/denemeler/${encodeURIComponent(slug)}`, {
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
			`${API_URL}/api/denemeler/ders-eslesme?dersler=${lessonDocumentIds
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

/**
 * POSTs to the deneme API. With a member's JWT the result is saved to their account; an expired
 * or invalid token (401) must not cost the student their exam, so the call is repeated without it.
 */
async function post<T>(path: string, body: unknown, jwt?: string | null): Promise<T> {
	const send = (token?: string | null) =>
		fetch(`${API_URL}/api/${path}`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				...(token ? { Authorization: `Bearer ${token}` } : {}),
			},
			body: JSON.stringify(body),
		});
	let response = await send(jwt);
	if (jwt && response.status === 401) response = await send();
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
	jwt?: string | null,
) {
	return post<SonucOzeti>(`denemeler/${encodeURIComponent(slug)}/sonuc`, body, jwt);
}

/** LGS exams first; the order within each group stays as it was. */
export const lgsOnce = (denemeler: DenemeSummary[]) => [
	...denemeler.filter((deneme) => deneme.sinavTuru === 'LGS'),
	...denemeler.filter((deneme) => deneme.sinavTuru !== 'LGS'),
];

/** What can be wrong with a question ("Bu soruda hata var"). */
export const HATA_NEDENLERI = [
	{ value: 'yanlis_cevap', label: 'Doğru cevap yanlış ya da yok' },
	{ value: 'soru_metni', label: 'Soruda yazım ya da bilgi hatası var' },
	{ value: 'gorsel', label: 'Şekil eksik ya da yanlış' },
	{ value: 'diger', label: 'Başka bir sorun' },
] as const;
export type HataNedeni = (typeof HATA_NEDENLERI)[number]['value'];
export const HATA_ACIKLAMA_SINIRI = 500;

export function reportQuestion(
	slug: string,
	input: { soruNo: number; neden: HataNedeni; aciklama: string },
) {
	return post<{ gonderildi: true }>(`denemeler/${encodeURIComponent(slug)}/hata-bildirimi`, input);
}

/** Every exam the signed-in member solved, newest first. */
export async function getMyDenemeResults(jwt: string): Promise<MyDenemeResult[]> {
	const response = await fetch(`${API_URL}/api/denemeler/benim`, {
		headers: { Authorization: `Bearer ${jwt}` },
	});
	if (!response.ok) throw new DenemeApiError('Deneme sonuçları alınamadı', response.status);
	const json = await response.json();
	return json.data ?? [];
}

/**
 * What a parent's number is asked for, and the marketing consent, kept apart as on the web
 * (marketing consent is separate, optional and never pre-ticked). The version is stored with each
 * request; keep the texts and the version equal to frontend/src/lib/deneme.ts.
 */
export const ILETISIM_ONAY_SURUMU = '2026-12-29';
export const GORUSME_METNI =
	'Velinin numarasını yazarsan Çağlar Hoca velini arar ve raporu 15 dakikada ücretsiz birlikte değerlendirirler. Numarayı yalnızca bu görüşme için istiyoruz.';
export const PAZARLAMA_IZNI_METNI =
	'İsteğe bağlı: Özel ders önerileri ve kampanyalar için de bu numaradan aranmak, SMS ve WhatsApp mesajı almak istiyorum.';

/** Leaves a parent's number for a call about the report: asking for the call is the consent. */
export function addParentNumber(
	raporAnahtari: string,
	input: { telefon: string; raporIzni: boolean; pazarlamaIzni: boolean; kaynak: string },
) {
	return post<{ telefon: string }>(`raporlar/${encodeURIComponent(raporAnahtari)}/veli`, {
		...input,
		aramaIzni: true,
		onaySurumu: ILETISIM_ONAY_SURUMU,
	});
}

export async function getRaporOzeti(key: string): Promise<RaporOzeti | null> {
	const response = await fetch(`${API_URL}/api/raporlar/${encodeURIComponent(key)}`, {
		headers: { 'Content-Type': 'application/json' },
	});
	if (response.status === 404) return null;
	if (!response.ok) throw new Error(`Rapor yüklenemedi (${response.status})`);
	return (await response.json()).data;
}

/** The report's short address on the website: it opens the PDF, or says it is being prepared. */
export function raporUrl(key: string) {
	return `${API_URL}/rapor/${encodeURIComponent(key)}`;
}
