import { Text } from 'react-native';
import { AracBaglantisi } from '@/components/features/hesaplama/baglanti';
import {
	Bolum,
	HesaplamaSayfasi,
	PARAGRAF,
} from '@/components/features/hesaplama/hesaplama-sayfasi';
import { LgsHesaplayici } from '@/components/features/hesaplama/lgs-hesaplayici';
import type { FaqItem } from '@/components/shared/faq-accordion';
import { DENEMELER_HREF } from '@/lib/hesaplama/araclar';

const SSS: FaqItem[] = [
	{
		question: "LGS'de net nasıl hesaplanır?",
		answer:
			"Her test için doğru sayısından yanlış sayısının üçte biri çıkarılır. Örneğin 15 doğru ve 3 yanlışı olan öğrencinin neti 15 − 1 = 14'tür. Boş sorular hesaba katılmaz.",
	},
	{
		question: 'Ağırlıklı net nedir?',
		answer:
			"Ağırlıklı net, netlerin LGS katsayılarıyla çarpılıp toplanmasıdır: Türkçe, matematik ve fen netleri 4 ile, inkılap tarihi, din kültürü ve yabancı dil netleri 1 ile çarpılır. En yüksek ağırlıklı net 270'tir. Puanı asıl belirleyen ise testlerin standart puanlarıdır.",
	},
	{
		question: 'Toplam net en fazla kaç olabilir?',
		answer:
			"LGS'de 90 soru olduğu için toplam net en fazla 90'dır: sözel oturumda 50, sayısal oturumda 40.",
	},
	{
		question: 'Netim eksi çıkabilir mi?',
		answer:
			'Evet, bir testte yanlış sayısı doğru sayısının üç katından fazlaysa o testin neti eksi çıkar.',
	},
];

export default function LgsNetScreen() {
	return (
		<HesaplamaSayfasi
			slug="lgs-net-hesaplama"
			hesaplayici={<LgsHesaplayici mod="net" />}
			sss={SSS}
			uyari="Netler MEB'in kuralına göre hesaplanır: her testte üç yanlış bir doğruyu götürür."
			cta={{
				metin:
					'Netlerini düzenli ölçmek için LGS denemesi çöz, hangi konularda net kaybettiğini gör.',
				href: DENEMELER_HREF,
				etiket: 'LGS denemelerine git',
			}}
		>
			<Bolum baslik="LGS net hesaplama nasıl yapılır?">
				<Text className={PARAGRAF}>
					Her testte doğru ve yanlış sayını gir. Araç her test için doğru − yanlış ÷ 3 işlemini
					yapar, test netlerini ve toplam netini gösterir. Doğru ve yanlış toplamı o testin soru
					sayısını geçerse seni uyarır.
				</Text>
				<Text className={PARAGRAF}>
					Netlerinin hangi puana karşılık gelebileceğini görmek için{' '}
					<AracBaglantisi slug="lgs-puan-hesaplama" metin="LGS puan hesaplama" /> aracına geç.
				</Text>
			</Bolum>
		</HesaplamaSayfasi>
	);
}
