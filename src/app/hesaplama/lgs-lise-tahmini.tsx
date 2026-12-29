import { Text } from 'react-native';
import { AracBaglantisi } from '@/components/features/hesaplama/baglanti';
import {
	Bolum,
	HesaplamaSayfasi,
	PARAGRAF,
} from '@/components/features/hesaplama/hesaplama-sayfasi';
import { LiseTahmini } from '@/components/features/hesaplama/lise-tahmini';
import type { FaqItem } from '@/components/shared/faq-accordion';
import { DENEMELER_HREF } from '@/lib/hesaplama/araclar';
import { ILLER } from '@/lib/hesaplama/lise-yuzdelik';

const IL_ADLARI = ILLER.map((il) => il.ad).join(', ');

const SSS: FaqItem[] = [
	{
		question: 'Yüzdelik dilim nedir?',
		answer:
			"Yüzdelik dilim, LGS'ye giren öğrenciler arasında senin önünde kalanların oranını gösterir. Yüzdelik dilimin 5 ise öğrencilerin yaklaşık yüzde 5'i senden yüksek puan almıştır. Sayı küçüldükçe sonuç daha iyidir.",
	},
	{
		question: 'Yüzdelik dilimimi nereden öğrenirim?',
		answer:
			'LGS sonuç belgende Türkiye geneli yüzdelik dilimin yazar. MEB puandan yüzdeliğe çeviren bir tablo yayımlamadığı için, sınavdan önce yüzdelik dilimi kesin olarak bilmek mümkün değildir.',
	},
	{
		question: 'Okulun en düşük yüzdeliği ne demek?',
		answer:
			'O yıl okula merkezi sınavla yerleşen son öğrencinin yüzdelik dilimidir. Senin yüzdeliğin bu sayıya eşit ya da ondan küçükse, geçen yılın sınırının içinde kalıyorsun demektir.',
	},
	{
		question: 'Listede çıkan okula kesin yerleşir miyim?',
		answer:
			"Hayır. Sınırlar her yıl başvuran öğrencilere, kontenjanlara ve tercih sıralarına göre değişir. Bu araç yalnızca geçen yılın verisiyle karşılaştırma yapar. Tercihlerini yaparken e-Okul'daki güncel bilgileri ve MEB'in tercih kılavuzunu esas almalısın.",
	},
	{
		question: 'Hangi iller var?',
		answer: `Şu an ${IL_ADLARI} var. Veriler il millî eğitim müdürlüklerinin resmî yayınlarından alınıyor; yeni iller eklendikçe listede görünecek.`,
	},
];

export default function LgsLiseTahminiScreen() {
	return (
		<HesaplamaSayfasi
			slug="lgs-lise-tahmini"
			hesaplayici={<LiseTahmini />}
			sss={SSS}
			uyari="Bu araç geçen yılın yerleştirme verisiyle karşılaştırma yapar; yerleşme tahmini ya da garantisi değildir. Resmî tercih e-Okul üzerinden, MEB'in tercih kılavuzuna göre yapılır."
			cta={{
				metin: 'Yüzdeliğini yükseltmek için önce eksiklerini gör: LGS denemelerini online çöz.',
				href: DENEMELER_HREF,
				etiket: 'Denemelere git',
			}}
		>
			<Bolum baslik="Bu araç nasıl çalışıyor?">
				<Text className={PARAGRAF}>
					İlini seç ve LGS sonuç belgendeki yüzdelik dilimini gir. Araç, ildeki sınavla öğrenci alan
					liselerin ve programların geçen yılki en düşük yüzdeliğini seninkiyle karşılaştırır. Geçen
					yılın sınırının içinde kalanları, sınıra yakın olanları ve geçen yıl verisi olmayanları
					ayrı listelerde gösterir.
				</Text>
				<Text className={PARAGRAF}>
					Okul türüne, ilçeye ve pansiyona göre listeyi daraltabilirsin. Puanını merak ediyorsan{' '}
					<AracBaglantisi slug="lgs-puan-hesaplama" metin="LGS puan hesaplama" /> aracına
					bakabilirsin.
				</Text>
			</Bolum>
			<Bolum baslik="Veriler nereden geliyor?">
				<Text className={PARAGRAF}>
					Okulların en düşük yüzdelikleri il millî eğitim müdürlüklerinin resmî yayınlarından
					alınır: İstanbul için İl MEM'in LGS taban puanları sayfasından, Kocaeli için İl MEM'in LGS
					tercih rehberinden. Her ilin kaynağı ve verinin yılı aracın altında yazar. Okulları biz
					değerlendirmiyoruz; yalnızca resmî veriyi gösteriyoruz.
				</Text>
			</Bolum>
		</HesaplamaSayfasi>
	);
}
