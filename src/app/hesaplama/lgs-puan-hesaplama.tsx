import { Text } from 'react-native';
import { AracBaglantisi } from '@/components/features/hesaplama/baglanti';
import {
	Bolum,
	HesaplamaSayfasi,
	PARAGRAF,
	Tablo,
} from '@/components/features/hesaplama/hesaplama-sayfasi';
import { LgsHesaplayici } from '@/components/features/hesaplama/lgs-hesaplayici';
import type { FaqItem } from '@/components/shared/faq-accordion';
import { DENEMELER_HREF } from '@/lib/hesaplama/araclar';
import { sayi } from '@/lib/hesaplama/bicim';
import { LGS_DERSLER, netBasinaPuan } from '@/lib/hesaplama/lgs';

const SSS: FaqItem[] = [
	{
		question: 'LGS puanı nasıl hesaplanır?',
		answer:
			'Her testte doğru sayısından yanlış sayısının üçte biri çıkarılarak net bulunur. MEB her testin netini o testi alan tüm öğrencilerin ortalamasına ve standart sapmasına göre standart puana çevirir. Türkçe, matematik ve fen standart puanları 4, inkılap tarihi, din kültürü ve yabancı dil 1 katsayıyla toplanır. Bu toplam, sınavdaki en düşük ve en yüksek değerlere göre 100 ile 500 arasına ölçeklenir.',
	},
	{
		question: "LGS'de 3 yanlış 1 doğruyu götürür mü?",
		answer:
			"Evet. LGS'de her testte üç yanlış cevap bir doğru cevabı götürür. Boş bırakılan sorular neti etkilemez.",
	},
	{
		question: 'Bu araç kesin puanımı gösterir mi?',
		answer:
			"Hayır. Gerçek puan, o yıl sınava giren tüm öğrencilerin sonuçlarına göre hesaplanır ve sınavdan önce bilinemez. Bu araç MEB'in yöntemini 2026 LGS'nin yayımlanmış verileriyle uygular ve size yakın bir tahmin verir.",
	},
	{
		question: 'Hangi ders LGS puanını daha çok etkiler?',
		answer:
			'Türkçe, matematik ve fen bilimleri 4 katsayılıdır, bu yüzden bu derslerdeki bir net, inkılap tarihi, din kültürü ve yabancı dildeki bir netten yaklaşık 2–3 kat daha fazla puan getirir.',
	},
	{
		question: "LGS'de kaç soru var, süre ne kadar?",
		answer:
			'LGS iki oturumdan oluşur. Sözel oturumda Türkçe, inkılap tarihi, din kültürü ve yabancı dilden toplam 50 soru için 75 dakika, sayısal oturumda matematik ve fen bilimlerinden toplam 40 soru için 80 dakika verilir.',
	},
];

export default function LgsPuanScreen() {
	return (
		<HesaplamaSayfasi
			slug="lgs-puan-hesaplama"
			hesaplayici={<LgsHesaplayici mod="puan" />}
			sss={SSS}
			uyari="Sonuç bir tahmindir. Gerçek LGS puanı, sınava giren tüm öğrencilerin sonuçlarıyla hesaplanır; aynı netler her yıl biraz farklı puana karşılık gelir."
			cta={{
				metin:
					'Puanını tahmin etmek için önce gerçek bir netin olsun: LGS denemesini online çöz, netini hemen gör.',
				href: DENEMELER_HREF,
				etiket: 'LGS denemelerine git',
			}}
		>
			<Bolum baslik="Bu araç puanı nasıl hesaplıyor?">
				<Text className={PARAGRAF}>
					Araç, MEB'in LGS başvuru kılavuzunda anlattığı yöntemi adım adım uygular. Önce her
					testteki netini bulur (doğru − yanlış ÷ 3). Sonra bu neti, 2026 LGS'de o testi alan
					öğrencilerin ortalamasına ve dağılımına göre standart puana çevirir. Standart puanlar
					katsayılarıyla toplanır ve 100–500 arasına ölçeklenir.
				</Text>
				<Text className={PARAGRAF}>
					Testlerin ortalama ve dağılım değerleri, MEB'in yayımladığı 2026 Merkezî Sınav
					Raporu'ndaki madde güçlük ve güvenirlik değerlerinden elde edildi. Bu nedenle hiç neti
					olmayan öğrenci yaklaşık 200, bütün soruları doğru yapan öğrenci 500 puan alır.
				</Text>
			</Bolum>

			<Bolum baslik="Bir net kaç puan eder?">
				<Text className={PARAGRAF}>
					Aşağıdaki değerler, bu aracın kullandığı modele göre her testte bir netin puana yaklaşık
					katkısıdır.
				</Text>
				<Tablo
					sutun="w-20"
					basliklar={['Test', 'Soru', '1 net ≈']}
					satirlar={LGS_DERSLER.map((ders) => [
						ders.ad,
						String(ders.soru),
						`${sayi(netBasinaPuan(ders.id))} puan`,
					])}
				/>
				<Text className={PARAGRAF}>
					Yalnızca netlerini merak ediyorsan{' '}
					<AracBaglantisi slug="lgs-net-hesaplama" metin="LGS net hesaplama" /> aracını
					kullanabilirsin. Sonuç belgendeki yüzdelik dilimle ilindeki liselere bakmak için{' '}
					<AracBaglantisi slug="lgs-lise-tahmini" metin="LGS lise tahmini" /> aracı var.
				</Text>
			</Bolum>
		</HesaplamaSayfasi>
	);
}
