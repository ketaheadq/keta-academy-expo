import { Text } from 'react-native';
import { AracBaglantisi } from '@/components/features/hesaplama/baglanti';
import {
	Bolum,
	HesaplamaSayfasi,
	PARAGRAF,
} from '@/components/features/hesaplama/hesaplama-sayfasi';
import { ObpHesaplayici } from '@/components/features/hesaplama/obp-hesaplayici';
import type { FaqItem } from '@/components/shared/faq-accordion';
import { aracPath } from '@/lib/hesaplama/araclar';

const SSS: FaqItem[] = [
	{
		question: 'OBP nasıl hesaplanır?',
		answer:
			"Ortaöğretim Başarı Puanı, 100 üzerinden diploma notunun 5 ile çarpılmasıyla bulunur. Örneğin diploma notu 80 olan öğrencinin OBP'si 400'dür. Diploma notu 50'nin altında olsa bile 50 kabul edilir, bu yüzden OBP en az 250, en fazla 500'dür.",
	},
	{
		question: 'OBP YKS puanına ne kadar eklenir?',
		answer:
			'OBP 0,12 katsayısıyla çarpılarak yerleştirme puanına eklenir. Diploma notu 80 olan öğrenci için bu katkı 400 × 0,12 = 48 puandır.',
	},
	{
		question: 'Geçen yıl bir programa yerleştiysem OBP katkısı değişir mi?',
		answer:
			'Evet. Bir önceki yıl YKS sonucuyla bir yükseköğretim programına yerleşen adayların OBP katsayısı yarıya iner, yani 0,06 olur. Bazı durumlar bu kuralın dışında tutulur; ayrıntılar ÖSYM kılavuzunda yer alır.',
	},
	{
		question: 'Diploma notum nasıl hesaplanır?',
		answer:
			"Diploma notu, lise boyunca alınan yıl sonu başarı puanlarından hesaplanır ve e-Okul'da ya da diplomanda yazar. Kesin değeri okulundan öğrenebilirsin.",
	},
];

export default function ObpScreen() {
	return (
		<HesaplamaSayfasi
			slug="obp-hesaplama"
			hesaplayici={<ObpHesaplayici />}
			sss={SSS}
			uyari="Hesap ÖSYM'nin yayımladığı kurala göre yapılır. Kesin OBP'n ÖSYM'nin sistemindeki diploma notuna göre belirlenir."
			cta={{
				metin: 'Diploma katkını bildin; şimdi netlerinle tahmini YKS puanını gör.',
				href: aracPath('yks-puan-hesaplama'),
				etiket: 'Puanını hesapla',
			}}
		>
			<Bolum baslik="OBP hesaplama nasıl yapılır?">
				<Text className={PARAGRAF}>
					Diploma notunu 100 üzerinden gir. Araç notunu 5 ile çarpıp OBP'ni, sonra 0,12 ile çarpıp
					yerleştirme puanına eklenecek katkıyı gösterir. Geçen yıl bir programa yerleştiysen kutuyu
					işaretle; katsayı 0,06'ya iner.
				</Text>
				<Text className={PARAGRAF}>
					Diploma notunu henüz bilmiyorsan dört yılın yıl sonu ortalamalarını girerek yaklaşık bir
					değer bulabilirsin. Ders bazında ortalaman için{' '}
					<AracBaglantisi slug="ders-ortalamasi-hesaplama" metin="ders ortalaması hesaplama" />{' '}
					aracına bakabilirsin.
				</Text>
			</Bolum>
		</HesaplamaSayfasi>
	);
}
