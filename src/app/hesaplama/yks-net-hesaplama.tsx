import { Text } from 'react-native';
import { AracBaglantisi } from '@/components/features/hesaplama/baglanti';
import {
	Bolum,
	HesaplamaSayfasi,
	PARAGRAF,
} from '@/components/features/hesaplama/hesaplama-sayfasi';
import { YksNetHesaplayici } from '@/components/features/hesaplama/yks-net-hesaplayici';
import type { FaqItem } from '@/components/shared/faq-accordion';
import { aracPath } from '@/lib/hesaplama/araclar';

const SSS: FaqItem[] = [
	{
		question: "TYT ve AYT'de net nasıl hesaplanır?",
		answer:
			"YKS'nin bütün testlerinde dört yanlış bir doğruyu götürür. Net, doğru sayısından yanlış sayısının dörtte biri çıkarılarak bulunur. Örneğin 30 doğru 8 yanlış, 30 − 2 = 28 net eder.",
	},
	{
		question: "TYT'de kaç soru var?",
		answer:
			"TYT'de 120 soru vardır: Türkçe 40, sosyal bilimler 20, temel matematik 40 ve fen bilimleri 20 soru.",
	},
	{
		question: 'TYT puanı hesaplanması için en az kaç net gerekir?',
		answer:
			"ÖSYM'nin kuralına göre TYT puanının hesaplanması için Türkçe ya da temel matematik testlerinden en az birinde 0,5 net yapmak gerekir.",
	},
	{
		question: 'Bu araç YKS puanımı da hesaplıyor mu?',
		answer:
			"Hayır, bu araç yalnızca netlerini gösterir. YKS puanı her yıl sınava girenlerin sonuçlarına göre ÖSYM'nin yaptığı standartlaştırmayla hesaplanır. Geçen yılın verileriyle tahmini puanını ve sıralamanı görmek için YKS puan hesaplama aracını kullanabilirsin.",
	},
];

export default function YksNetScreen() {
	return (
		<HesaplamaSayfasi
			slug="yks-net-hesaplama"
			hesaplayici={<YksNetHesaplayici />}
			sss={SSS}
			uyari="Netler ÖSYM'nin kuralına göre hesaplanır: dört yanlış bir doğruyu götürür. Tahmini puan için YKS puan hesaplama aracına bakabilirsin."
			cta={{
				metin: 'Netlerini hesapladın; şimdi tahmini YKS puanını ve yaklaşık sıralamanı gör.',
				href: aracPath('yks-puan-hesaplama'),
				etiket: 'Puanını hesapla',
			}}
		>
			<Bolum baslik="TYT ve AYT testleri">
				<Text className={PARAGRAF}>
					TYT'de Türkçe, sosyal bilimler, temel matematik ve fen bilimleri testleri vardır. AYT'de
					ise türk dili ve edebiyatı–sosyal bilimler 1, sosyal bilimler 2, matematik ve fen
					bilimleri testleri bulunur. Hangi AYT testlerinin puanına gireceği, hedeflediğin puan
					türüne (sayısal, eşit ağırlık, sözel) bağlıdır.
				</Text>
				<Text className={PARAGRAF}>
					Netlerinden tahmini puanını ve sıralamanı görmek için{' '}
					<AracBaglantisi slug="yks-puan-hesaplama" metin="YKS puan hesaplama" /> aracını
					kullanabilirsin.
				</Text>
				<Text className={PARAGRAF}>
					Yerleştirme puanına eklenen diploma katkısını görmek için{' '}
					<AracBaglantisi slug="obp-hesaplama" metin="OBP hesaplama" /> aracını kullanabilirsin.
				</Text>
			</Bolum>
		</HesaplamaSayfasi>
	);
}
