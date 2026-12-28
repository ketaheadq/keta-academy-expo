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

export type DenemeDetail = DenemeSummary & { sorular: Soru[] };

export type SonucOzeti = {
	sonucAnahtari: string;
	dogru: number;
	yanlis: number;
	bos: number;
	net: number;
	soruSayisi: number;
	konular: string[];
	/** YouTube solutions: one video for the whole exam and/or one per question. */
	videoCozumler?: { deneme: string | null; sorular: { no: number; url: string }[] };
};

/** One exam a member solved while signed in, with its report when one was asked for. */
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
 * The two call/message consents on the report forms, kept apart as on the web (marketing consent
 * is separate, optional and never pre-ticked). The version is stored with each request; keep the
 * texts and the version equal to frontend/src/lib/deneme.ts.
 */
export const ILETISIM_ONAY_SURUMU = '2026-12-15';
export const ARAMA_IZNI_METNI =
	'Raporun benimle birlikte değerlendirilmesi için bu numaradan aranmak istiyorum.';
export const PAZARLAMA_IZNI_METNI =
	'İsteğe bağlı: Özel ders önerileri ve kampanyalar için bu numaradan aranmak, SMS ve WhatsApp mesajı almak istiyorum.';

export type RaporTalebiInput = {
	adSoyad: string;
	telefon: string;
	yakinlik: Yakinlik;
	raporIzni: boolean;
	aramaIzni: boolean;
	pazarlamaIzni: boolean;
	onaySurumu: string;
	kaynak: string;
};

export function requestReport(sonucAnahtari: string, input: RaporTalebiInput, jwt?: string | null) {
	return post<{ telefon: string; raporAnahtari: string }>(
		'denemeler/rapor-talebi',
		{ sonucAnahtari, ...input },
		jwt,
	);
}

export function addParentNumber(raporAnahtari: string, input: Omit<RaporTalebiInput, 'yakinlik'>) {
	return post<{ telefon: string }>(`raporlar/${encodeURIComponent(raporAnahtari)}/veli`, input);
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

/** Every "why we ask for your number" bullet in the report request form. */
export const ANALIZ_MADDELERI = [
	'Yanlış ve boş bıraktığın her soru: doğru cevap, çözüm ve ipucu',
	'Konu konu başarı oranın',
	'Eksik konuların için izlemen gereken dersler',
	'Yapay zekâ ile hazırlanan konu yorumları ve bir haftalık çalışma planı',
];
