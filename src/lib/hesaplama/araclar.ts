/** The calculator screens under /hesaplama, same slugs as the website; shared by the hub and the screens. */
export const HESAPLAMA_BASE_PATH = '/hesaplama';

export const DENEMELER_HREF = '/deneme-sinavlari';
export const YAZILI_SORULARI_HREF = '/yazili-sorulari';

export type AracSlug =
	| 'lgs-puan-hesaplama'
	| 'lgs-net-hesaplama'
	| 'lgs-lise-tahmini'
	| 'yks-net-hesaplama'
	| 'yks-puan-hesaplama'
	| 'obp-hesaplama'
	| 'takdir-tesekkur-hesaplama'
	| 'ders-ortalamasi-hesaplama';

export interface Arac {
	slug: AracSlug;
	/** Short name for links and cards. */
	ad: string;
	/** The screen's heading. */
	baslik: string;
	/** One line for cards and the page header. */
	ozet: string;
	grup: 'LGS' | 'YKS' | 'Okul';
}

export const ARACLAR: readonly Arac[] = [
	{
		slug: 'lgs-puan-hesaplama',
		ad: 'LGS puan hesaplama',
		baslik: 'LGS puan hesaplama',
		ozet: 'Doğru ve yanlışlarını gir; netlerini ve 500 üzerinden tahmini LGS puanını hemen gör.',
		grup: 'LGS',
	},
	{
		slug: 'lgs-net-hesaplama',
		ad: 'LGS net hesaplama',
		baslik: 'LGS net hesaplama',
		ozet: '3 yanlış 1 doğruyu götürür: her testteki netini ve toplam netini saniyede hesapla.',
		grup: 'LGS',
	},
	{
		slug: 'lgs-lise-tahmini',
		ad: 'LGS lise tahmini',
		baslik: 'LGS lise tahmini: yüzdelik dilimine göre liseler',
		ozet: 'Yüzdelik dilimini gir; ilindeki liselerin geçen yılki en düşük yüzdelikleriyle karşılaştır.',
		grup: 'LGS',
	},
	{
		slug: 'yks-net-hesaplama',
		ad: 'TYT ve AYT net hesaplama',
		baslik: 'YKS net hesaplama: TYT ve AYT',
		ozet: '4 yanlış 1 doğruyu götürür: TYT ve AYT testlerinde ders ders netini hesapla.',
		grup: 'YKS',
	},
	{
		slug: 'yks-puan-hesaplama',
		ad: 'YKS puan hesaplama',
		baslik: 'YKS puan hesaplama: TYT, SAY, EA, SÖZ, DİL',
		ozet: "TYT ve AYT netlerinden tahmini puanlarını ve 2026'ya göre yaklaşık sıralamanı gör.",
		grup: 'YKS',
	},
	{
		slug: 'obp-hesaplama',
		ad: 'OBP hesaplama',
		baslik: 'OBP hesaplama',
		ozet: 'Diploma notundan Ortaöğretim Başarı Puanını ve YKS puanına katkısını hesapla.',
		grup: 'YKS',
	},
	{
		slug: 'takdir-tesekkur-hesaplama',
		ad: 'Takdir teşekkür hesaplama',
		baslik: 'Takdir teşekkür hesaplama',
		ozet: 'Ders puanlarını ve haftalık saatlerini gir; ağırlıklı ortalamanı ve belgeni gör.',
		grup: 'Okul',
	},
	{
		slug: 'ders-ortalamasi-hesaplama',
		ad: 'Ders ortalaması hesaplama',
		baslik: 'Ders ortalaması hesaplama',
		ozet: 'Yazılı, performans ve proje notlarından dönem puanını ve yıl sonu puanını bul.',
		grup: 'Okul',
	},
];

export function aracPath(slug: AracSlug): string {
	return `${HESAPLAMA_BASE_PATH}/${slug}`;
}

export function getArac(slug: AracSlug): Arac {
	const arac = ARACLAR.find((item) => item.slug === slug);
	if (!arac) throw new Error(`Unknown calculator: ${slug}`);
	return arac;
}
