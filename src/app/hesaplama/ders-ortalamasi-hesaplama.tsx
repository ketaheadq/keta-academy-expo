import { Text } from 'react-native';
import { AracBaglantisi } from '@/components/features/hesaplama/baglanti';
import { DersOrtalamasiHesaplayici } from '@/components/features/hesaplama/ders-ortalamasi-hesaplayici';
import {
	Bolum,
	HesaplamaSayfasi,
	PARAGRAF,
} from '@/components/features/hesaplama/hesaplama-sayfasi';
import type { FaqItem } from '@/components/shared/faq-accordion';
import { YAZILI_SORULARI_HREF } from '@/lib/hesaplama/araclar';

const SSS: FaqItem[] = [
	{
		question: 'Lisede dönem puanı nasıl hesaplanır?',
		answer:
			'Lisede bir dersin dönem puanı, o dönem alınan yazılı, performans görevi ve proje puanlarının aritmetik ortalamasıdır. Her not eşit ağırlıkla hesaba girer.',
	},
	{
		question: 'Ortaokulda dönem puanı nasıl hesaplanır?',
		answer:
			'6, 7 ve 8. sınıflarda önce proje ve ders etkinliklerine katılım (performans) puanlarının ortalaması alınır. Bu değer tek bir not gibi yazılı puanlarına eklenir ve hepsinin ortalaması dönem puanını verir.',
	},
	{
		question: 'Yıl sonu puanı nasıl bulunur?',
		answer: 'Bir dersin yıl sonu puanı, 1. ve 2. dönem puanlarının aritmetik ortalamasıdır.',
	},
	{
		question: 'Lisede bir dersten geçmek için kaç puan gerekir?',
		answer:
			'Lisede bir dersin yıl sonu puanı en az 50 ise ders geçilmiş sayılır. 2. dönem puanı en az 70 olan öğrenci de, yıl sonu puanına bakılmadan o dersten başarılı sayılır.',
	},
];

export default function DersOrtalamasiScreen() {
	return (
		<HesaplamaSayfasi
			slug="ders-ortalamasi-hesaplama"
			hesaplayici={<DersOrtalamasiHesaplayici />}
			sss={SSS}
			uyari="Hesap MEB yönetmeliklerindeki genel kurala göre yapılır. Okulundaki not sayısı ve yuvarlama farklı olabilir; kesin puanın e-Okul'da yazandır."
			cta={{
				metin:
					'Bir sonraki yazılıya hazırlan: sınıfına ve dersine göre yazılı sorularını online çöz.',
				href: YAZILI_SORULARI_HREF,
				etiket: 'Yazılı sorularına git',
			}}
		>
			<Bolum baslik="Ders ortalaması hesaplama nasıl yapılır?">
				<Text className={PARAGRAF}>
					Önce kademeni seç. Yazılı, performans ve proje notlarını gir; araç o dönemin puanını
					hesaplar. İki dönemin puanını girdiğinde yıl sonu puanını ve dersten geçip geçmediğini
					görürsün.
				</Text>
				<Text className={PARAGRAF}>
					Bütün derslerinin ağırlıklı ortalamasını ve belge durumunu görmek için{' '}
					<AracBaglantisi slug="takdir-tesekkur-hesaplama" metin="takdir teşekkür hesaplama" />{' '}
					aracına geç.
				</Text>
			</Bolum>
		</HesaplamaSayfasi>
	);
}
