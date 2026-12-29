import { Text } from 'react-native';
import { AracBaglantisi } from '@/components/features/hesaplama/baglanti';
import {
	Bolum,
	HesaplamaSayfasi,
	PARAGRAF,
	Tablo,
} from '@/components/features/hesaplama/hesaplama-sayfasi';
import { YksPuanHesaplayici } from '@/components/features/hesaplama/yks-puan-hesaplayici';
import type { FaqItem } from '@/components/shared/faq-accordion';
import { aracPath } from '@/lib/hesaplama/araclar';
import { sayi } from '@/lib/hesaplama/bicim';
import { netBasinaPuanlar, YKS_VERI_YILI } from '@/lib/hesaplama/yks-puan';

const SSS: FaqItem[] = [
	{
		question: 'YKS puanı nasıl hesaplanır?',
		answer:
			'ÖSYM önce her testteki ham puanını bulur: doğru sayısından yanlış sayısının dörtte biri çıkarılır. Bu ham puan, o yıl lise son sınıftaki adayların ortalamasına ve standart sapmasına göre standart puana çevrilir. Standart puanlar puan türünün ağırlıklarıyla toplanır ve en düşüğü 100, en yükseği 500 olacak şekilde ölçeklenir.',
	},
	{
		question: "Puan türlerinde TYT ve AYT'nin ağırlığı ne kadar?",
		answer:
			"TYT puanında Türkçe ve temel matematik yüzde 33'er, sosyal ve fen bilimleri yüzde 17'şer ağırlığa sahiptir. SAY, EA, SÖZ ve DİL puanlarında TYT yüzde 40, ilgili AYT ya da YDT testleri yüzde 60 ağırlık taşır.",
	},
	{
		question: 'TYT puanının hesaplanması için kaç net gerekir?',
		answer:
			"ÖSYM'nin kuralına göre Türkçe ya da temel matematik testlerinden en az birinde 0,5 ham puan gerekir. SAY, EA, SÖZ ve DİL puanları için ayrıca puan türünün AYT ya da YDT testlerinden en az birinde 0,5 ham puan gerekir.",
	},
	{
		question: 'Bu araç kesin puanımı ve sıralamamı gösterir mi?',
		answer: `Hayır. Araç ${YKS_VERI_YILI} YKS'nin ortalamalarına ve standart sapmalarına göre tahmin yapar. Gerçek puan, sınava giren adayların o yılki sonuçlarına göre hesaplanır; aynı netler her yıl biraz farklı puana karşılık gelir. Sıralama da ${YKS_VERI_YILI}'daki puan dağılımına göre yaklaşık bir değerdir.`,
	},
	{
		question: 'Yerleştirme puanı ile sınav puanı arasındaki fark ne?',
		answer:
			"Yerleştirme puanı, sınav puanına Ortaöğretim Başarı Puanının (OBP) 0,12 ile çarpılmış hâli eklenerek bulunur. Önceki yıl bir programa yerleşenlerde bu katsayı 0,06'dır. Tercihlerde yerleştirme puanı kullanılır.",
	},
];

const AGIRLIK_SATIRLARI = [
	{ test: 'TYT (dört test birlikte)', say: 40, ea: 40, soz: 40, dil: 40 },
	{ test: 'AYT Matematik', say: 30, ea: 30, soz: null, dil: null },
	{ test: 'AYT Fizik, Kimya, Biyoloji', say: "10'ar", ea: null, soz: null, dil: null },
	{ test: 'AYT Türk Dili ve Edebiyatı', say: null, ea: 18, soz: 18, dil: null },
	{ test: 'AYT Tarih-1', say: null, ea: 7, soz: 7, dil: null },
	{ test: 'AYT Coğrafya-1', say: null, ea: 5, soz: 5, dil: null },
	{ test: 'AYT Tarih-2, Coğrafya-2', say: null, ea: null, soz: "8'er", dil: null },
	{ test: 'AYT Felsefe Grubu', say: null, ea: null, soz: 9, dil: null },
	{ test: 'AYT Din Kültürü / Ek Felsefe', say: null, ea: null, soz: 5, dil: null },
	{ test: 'YDT', say: null, ea: null, soz: null, dil: 60 },
] as const;

const SAY_KATSAYI = netBasinaPuanlar('SAY');

const SAY_ORNEK = [
	{ id: 'tyt-turkce', ad: 'TYT Türkçe' },
	{ id: 'tyt-matematik', ad: 'TYT Temel Matematik' },
	{ id: 'ayt-matematik', ad: 'AYT Matematik' },
	{ id: 'ayt-fizik', ad: 'AYT Fizik' },
	{ id: 'ayt-kimya', ad: 'AYT Kimya' },
	{ id: 'ayt-biyoloji', ad: 'AYT Biyoloji' },
] as const;

const hucre = (deger: number | string | null) => (deger === null ? '–' : `%${deger}`);

export default function YksPuanScreen() {
	return (
		<HesaplamaSayfasi
			slug="yks-puan-hesaplama"
			hesaplayici={<YksPuanHesaplayici />}
			sss={SSS}
			uyari={`Sonuçlar ${YKS_VERI_YILI} YKS verilerine göre yapılmış tahminlerdir, ÖSYM'nin resmî puanı değildir. Gerçek puanın ve sıralaman sınava girenlerin o yılki sonuçlarına göre belirlenir.`}
			cta={{
				metin: 'Netlerini bilmiyorsan önce doğru ve yanlışlarından TYT ve AYT netlerini hesapla.',
				href: aracPath('yks-net-hesaplama'),
				etiket: 'Netini hesapla',
			}}
		>
			<Bolum baslik="Bu araç puanı nasıl hesaplıyor?">
				<Text className={PARAGRAF}>
					Araç, ÖSYM'nin YKS kılavuzunda anlattığı yöntemi uygular. Her testteki netini (doğru −
					yanlış ÷ 4) {YKS_VERI_YILI} YKS'de lise son sınıftaki adayların standart sapmasına göre
					standart puana çevirir, puan türünün ağırlıklarıyla toplar ve 100–500 arasına ölçekler.
					Ortalama ve standart sapma değerleri ÖSYM'nin yayımladığı {YKS_VERI_YILI} YKS sayısal
					bilgilerinden alındı.
				</Text>
				<Text className={PARAGRAF}>
					Hiç neti olmayan biri yaklaşık 100, bütün soruları doğru yapan biri 500 puan alır.{' '}
					{YKS_VERI_YILI} ortalamalarındaki netlerle hesaplanan puanlar, o yılın ortanca puanlarına
					yakın çıkar. Yine de bu bir tahmindir; gelecek sınavın soruları ve adayları değiştikçe
					puanlar da değişir.
				</Text>
			</Bolum>

			<Bolum baslik="Puan türlerinde testlerin ağırlıkları">
				<Text className={PARAGRAF}>ÖSYM'nin YKS kılavuzundaki ağırlıklar şöyledir:</Text>
				<Tablo
					sutun="w-12"
					basliklar={['Test', 'SAY', 'EA', 'SÖZ', 'DİL']}
					satirlar={AGIRLIK_SATIRLARI.map((satir) => [
						satir.test,
						hucre(satir.say),
						hucre(satir.ea),
						hucre(satir.soz),
						hucre(satir.dil),
					])}
				/>
				<Text className={PARAGRAF}>
					TYT puanının kendisinde Türkçe ve temel matematik %33'er, sosyal ve fen bilimleri %17'şer
					ağırlığa sahiptir.
				</Text>
			</Bolum>

			<Bolum baslik="Sayısalda bir net kaç puan eder?">
				<Text className={PARAGRAF}>
					Bu aracın modeline göre SAY puanında bir netin yaklaşık katkısı aşağıdadır. AYT
					testlerinin neti, TYT testlerininkinden yaklaşık iki kat fazla puan getirir.
				</Text>
				<Tablo
					sutun="w-24"
					basliklar={['Test', '1 net ≈']}
					satirlar={SAY_ORNEK.map((test) => [test.ad, `${sayi(SAY_KATSAYI[test.id] ?? 0)} puan`])}
				/>
			</Bolum>

			<Bolum baslik="Sıralama tahmini nasıl yapılıyor?">
				<Text className={PARAGRAF}>
					ÖSYM, {YKS_VERI_YILI} YKS'de her puan türünde belirli puanların üstünde kaç aday olduğunu
					yayımladı. Araç, senin tahmini puanını bu dağılıma yerleştirip o yıl aynı ya da daha
					yüksek puan alan yaklaşık aday sayısını gösterir. Bu sayı OBP eklenmemiş sınav puanına
					göredir; tercihlerde kullanılan başarı sırası yerleştirme puanıyla belirlenir.
				</Text>
				<Text className={PARAGRAF}>
					Yalnızca netlerini görmek istersen{' '}
					<AracBaglantisi slug="yks-net-hesaplama" metin="TYT ve AYT net hesaplama" />, diploma
					katkını ayrıca görmek istersen{' '}
					<AracBaglantisi slug="obp-hesaplama" metin="OBP hesaplama" /> aracını kullanabilirsin.
				</Text>
			</Bolum>
		</HesaplamaSayfasi>
	);
}
