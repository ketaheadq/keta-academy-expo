import { API_URL, mediaUrl } from '@/lib/api';
import { cachedRequest } from '@/lib/request-cache';

export type Slide = {
	id: string | number;
	baslik: string;
	altMetin: string | null;
	butonYazisi: string | null;
	link: string | null;
	gorselUrl: string | null;
};

/** The hero cards used when no slide is set up in the panel ("Anasayfa Slaytı") yet. */
export const DEFAULT_SLIDES: Slide[] = [
	{
		id: 'dersler',
		baslik: 'Ders izle',
		altMetin: 'Konu anlatımları ve soru çözümleri. Kaldığın yerden devam et.',
		butonYazisi: 'Derslere git',
		link: '/kurslar',
		gorselUrl: null,
	},
	{
		id: 'deneme',
		baslik: 'Deneme çöz',
		altMetin: 'LGS ve okul sınavı denemeleri. Bitirince netini hemen gör.',
		butonYazisi: 'Denemeleri gör',
		link: '/deneme-sinavlari',
		gorselUrl: null,
	},
	{
		id: 'rapor',
		baslik: 'Eksiğini gör',
		altMetin: 'Konu konu analiz raporu ve izlemen gereken dersler. Veliler için PDF.',
		butonYazisi: 'Örnek rapora bak',
		link: '/ornek-deneme-raporu.pdf',
		gorselUrl: null,
	},
];

export function getHomeSlides(): Promise<Slide[]> {
	// Failures fall back to the default hero but are not cached, so the next visit retries.
	return cachedRequest('home:slides', requestHomeSlides).catch(() => DEFAULT_SLIDES);
}

async function requestHomeSlides(): Promise<Slide[]> {
	const response = await fetch(`${API_URL}/api/mobile/slides`);
	if (!response.ok) throw new Error(`Slaytlar yüklenemedi (${response.status})`);
	const { data } = (await response.json()) as { data?: Slide[] };
	const slides = (data ?? []).map((slide) => ({ ...slide, gorselUrl: mediaUrl(slide.gorselUrl) }));
	return slides.length ? slides : DEFAULT_SLIDES;
}
