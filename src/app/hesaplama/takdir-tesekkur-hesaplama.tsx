import { Text } from 'react-native';
import { AracBaglantisi } from '@/components/features/hesaplama/baglanti';
import {
	Bolum,
	HesaplamaSayfasi,
	PARAGRAF,
} from '@/components/features/hesaplama/hesaplama-sayfasi';
import { TakdirHesaplayici } from '@/components/features/hesaplama/takdir-hesaplayici';
import type { FaqItem } from '@/components/shared/faq-accordion';
import { YAZILI_SORULARI_HREF } from '@/lib/hesaplama/araclar';

const SSS: FaqItem[] = [
	{
		question: 'Takdir ve teşekkür kaç ortalamayla alınır?',
		answer:
			'Ağırlıklı ortalaması 85,00 ve üzeri olan öğrenci takdir, 70,00 ile 84,99 arasında olan öğrenci teşekkür belgesine aday olur. Lisede ayrıca tüm derslerden başarılı olmak ve davranış şartlarını sağlamak gerekir.',
	},
	{
		question: 'Ağırlıklı ortalama nasıl hesaplanır?',
		answer:
			'Her dersin puanı o dersin haftalık ders saatiyle çarpılır, bu çarpımlar toplanır ve toplam haftalık ders saatine bölünür. Bu yüzden haftada 6 saat olan bir dersin notu, 2 saatlik bir dersin notundan üç kat fazla etkiler.',
	},
	{
		question: 'Haftalık ders saatlerini nereden öğrenirim?',
		answer:
			"Haftalık ders saatlerini karnende, e-Okul'da ya da okulunun ders programında görebilirsin.",
	},
	{
		question: 'Ortaokulda takdir ve teşekkür hâlâ veriliyor mu?',
		answer:
			'Belge koşulları kademeye ve yönetmelik değişikliklerine göre farklılık gösterebilir. Kendi okulunda geçerli kuralı okul idaresinden öğrenmeni öneririz.',
	},
];

export default function TakdirTesekkurScreen() {
	return (
		<HesaplamaSayfasi
			slug="takdir-tesekkur-hesaplama"
			hesaplayici={<TakdirHesaplayici />}
			sss={SSS}
			uyari="Sonuç yalnızca ortalamaya göredir. Belge verilip verilmeyeceğine davranış ve diğer şartlarla birlikte okul karar verir."
			cta={{
				metin: 'Ortalamanı yükseltmek için önce eksiklerini bul: yazılı sorularını online çöz.',
				href: YAZILI_SORULARI_HREF,
				etiket: 'Yazılı sorularına git',
			}}
		>
			<Bolum baslik="Takdir teşekkür hesaplama nasıl yapılır?">
				<Text className={PARAGRAF}>
					Listeye derslerini ve her dersin haftalık ders saatini yaz, karşısına o dersin puanını
					gir. Ders ekleyip silebilirsin. Araç ağırlıklı ortalamanı hesaplar, takdir ya da teşekküre
					ulaşıp ulaşmadığını ve bir sonraki belge için kaç puan kaldığını gösterir.
				</Text>
				<Text className={PARAGRAF}>
					Bir dersin puanını yazılı ve performans notlarından hesaplamak için{' '}
					<AracBaglantisi slug="ders-ortalamasi-hesaplama" metin="ders ortalaması hesaplama" />{' '}
					aracını kullan.
				</Text>
			</Bolum>
		</HesaplamaSayfasi>
	);
}
