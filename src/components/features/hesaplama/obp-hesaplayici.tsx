import { useState } from 'react';
import { Text, View } from 'react-native';
import { sayi } from '@/lib/hesaplama/bicim';
import { puanlariOku } from '@/lib/hesaplama/girdi';
import { ortalama } from '@/lib/hesaplama/okul';
import {
	KartBasligi,
	KartKutusu,
	MetinDugmesi,
	SayiAlani,
	SonucKutusu,
	SonucPaneli,
} from './alanlar';
import { DiplomaAlani, useDiploma } from './diploma-alani';

const YILLAR = [9, 10, 11, 12] as const;

export function ObpHesaplayici() {
	const diploma = useDiploma();
	const [yillar, setYillar] = useState<string[]>(['', '', '', '']);
	const { sonuc } = diploma;
	const yillikOrtalama = ortalama(puanlariOku(yillar));
	const varsayilanKatsayi = diploma.yerlesti ? '0,06' : '0,12';

	return (
		<View className="gap-5">
			<KartKutusu className="gap-3">
				<DiplomaAlani
					form={diploma}
					yerlestiMetni="Geçen yılki YKS ile bir programa yerleştim (katsayı yarıya iner)"
				/>
			</KartKutusu>

			<KartKutusu className="gap-3">
				<KartBasligi metin="Diploma notunu bilmiyor musun?" />
				<Text className="text-sm leading-relaxed text-muted-foreground">
					Her yılın yıl sonu başarı puanını gir; ortalamalarını alalım. Yıllar arasında haftalık
					ders saatin çok farklıysa e-Okul'daki diploma puanın bundan biraz ayrılabilir.
				</Text>
				<View className="flex-row gap-2">
					{YILLAR.map((yil, index) => (
						<SayiAlani
							key={yil}
							className="flex-1"
							alan={`yil-${yil}`}
							label={`${yil}. sınıf`}
							value={yillar[index]}
							onChange={(value) =>
								setYillar((prev) => prev.map((item, i) => (i === index ? value : item)))
							}
							max={100}
							ondalik
							placeholder="–"
						/>
					))}
				</View>
				{yillikOrtalama === null ? null : (
					<View className="flex-row flex-wrap items-center gap-x-3">
						<Text className="text-sm text-foreground">
							Yaklaşık diploma notu: <Text className="font-bold">{sayi(yillikOrtalama)}</Text>
						</Text>
						<MetinDugmesi
							testID="hesap-bunu-kullan"
							onPress={() => diploma.setDiploma(yillikOrtalama.toFixed(2).replace('.', ','))}
							metin="Bunu kullan"
						/>
					</View>
				)}
			</KartKutusu>

			<SonucPaneli
				etiket="Ortaöğretim Başarı Puanı (OBP)"
				deger={sonuc ? sayi(sonuc.obp) : '–'}
				altBilgi={
					sonuc && diploma.not < 50
						? "ÖSYM, 50'nin altındaki diploma notunu 50 sayar; bu yüzden OBP en az 250'dir."
						: 'OBP = diploma notu × 5. En düşük 250, en yüksek 500.'
				}
			>
				<View className="flex-row gap-3">
					<SonucKutusu etiket="YKS puanına katkı" deger={sonuc ? `+${sayi(sonuc.katki)}` : '–'} />
					<SonucKutusu etiket="Katsayı" deger={sonuc ? sayi(sonuc.katsayi) : varsayilanKatsayi} />
				</View>
			</SonucPaneli>
		</View>
	);
}
