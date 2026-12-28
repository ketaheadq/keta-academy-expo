import { useState } from 'react';
import { Text, View } from 'react-native';
import { sayi } from '@/lib/hesaplama/bicim';
import { puanlariOku, sayiOku } from '@/lib/hesaplama/girdi';
import {
	dersGecildi,
	type Kademe,
	liseDonemPuani,
	ortalama,
	ortaokulDonemPuani,
} from '@/lib/hesaplama/okul';
import {
	KartBasligi,
	KartKutusu,
	KucukNot,
	MetinDugmesi,
	SayiAlani,
	SecimGrubu,
	SonucPaneli,
	SonucSatiri,
} from './alanlar';

const KADEMELER = [
	{ deger: 'lise', ad: 'Lise (9–12)' },
	{ deger: 'ortaokul', ad: 'Ortaokul (6–8)' },
] as const;

const METINLER: Record<Kademe, { performans: string; donem: string; yilSonu: string }> = {
	lise: {
		performans: 'Performans görevleri',
		donem:
			'Lisede yazılı, performans ve proje puanlarının hepsi eşit sayılır ve aritmetik ortalaması alınır. Boş kutular hesaba katılmaz.',
		yilSonu:
			'Lisede bir dersten geçmek için yıl sonu puanının en az 50 olması ya da 2. dönem puanının en az 70 olması yeterlidir.',
	},
	ortaokul: {
		performans: 'Ders etkinliklerine katılım (performans)',
		donem:
			'Ortaokulda proje ve etkinlik puanlarının ortalaması bir not sayılır, yazılılarla birlikte ortalaması alınır. Boş kutular hesaba katılmaz.',
		yilSonu:
			"Ortaokulda yıl sonu puanı 50'nin altında kalan dersler sınıf geçmeyi etkileyebilir. Ayrıntıyı okulundan öğren.",
	},
};

type Notlar = { yazili: string[]; performans: string[]; proje: string[] };

function donemPuaniHesapla(kademe: Kademe, notlar: Notlar): number | null {
	const sinavlar = puanlariOku(notlar.yazili);
	const etkinlikler = puanlariOku(notlar.performans);
	const projeler = puanlariOku(notlar.proje);
	return kademe === 'ortaokul'
		? ortaokulDonemPuani({ sinavlar, projeler, etkinlikler })
		: liseDonemPuani([...sinavlar, ...etkinlikler, ...projeler]);
}

export function DersOrtalamasiHesaplayici() {
	const [kademe, setKademe] = useState<Kademe>('lise');
	const [notlar, setNotlar] = useState<Notlar>({
		yazili: ['', '', ''],
		performans: ['', '', ''],
		proje: [''],
	});
	const [birinci, setBirinci] = useState('');
	const [ikinci, setIkinci] = useState('');

	const metin = METINLER[kademe];
	const donemPuani = donemPuaniHesapla(kademe, notlar);
	const d1 = sayiOku(birinci);
	const d2 = sayiOku(ikinci);
	const yilSonu = Number.isFinite(d1) && Number.isFinite(d2) ? ortalama([d1, d2]) : null;

	const grup = (tur: keyof Notlar, baslik: string, etiket: string) => (
		<NotGrubu
			alan={tur}
			baslik={baslik}
			etiket={etiket}
			degerler={notlar[tur]}
			setDegerler={(degerler) => setNotlar((prev) => ({ ...prev, [tur]: degerler }))}
		/>
	);

	return (
		<View className="gap-5">
			<SecimGrubu
				alan="kademe"
				etiket="Okul kademesi"
				secenekler={KADEMELER}
				deger={kademe}
				onChange={setKademe}
			/>

			<KartKutusu className="gap-5">
				<KartBasligi metin="1. Dönem puanı" />
				{grup('yazili', 'Yazılı sınavlar', 'yazılı')}
				{grup('performans', metin.performans, 'performans')}
				{grup('proje', 'Proje', 'proje')}
				<KucukNot metin={metin.donem} />
			</KartKutusu>

			<KartKutusu className="gap-4">
				<KartBasligi metin="2. Yıl sonu puanı" />
				<View className="flex-row gap-3">
					<SayiAlani
						className="flex-1"
						alan="donem-1"
						label="1. dönem puanı"
						value={birinci}
						onChange={setBirinci}
						max={100}
						ondalik
						placeholder="–"
					/>
					<SayiAlani
						className="flex-1"
						alan="donem-2"
						label="2. dönem puanı"
						value={ikinci}
						onChange={setIkinci}
						max={100}
						ondalik
						placeholder="–"
					/>
				</View>
				{donemPuani === null ? null : (
					<MetinDugmesi
						testID="hesap-doneme-yaz"
						onPress={() =>
							(birinci === '' ? setBirinci : setIkinci)(donemPuani.toFixed(2).replace('.', ','))
						}
						metin={`Yukarıdaki dönem puanını ${birinci === '' ? '1.' : '2.'} döneme yaz`}
					/>
				)}
				<KucukNot metin={metin.yilSonu} />
			</KartKutusu>

			<SonucPaneli
				etiket="Dönem puanı"
				deger={donemPuani === null ? '–' : sayi(donemPuani)}
				altBilgi="e-Okul puanları yuvarlayabilir, küçük farklar bundan gelir."
			>
				<SonucSatiri etiket="Yıl sonu puanı" deger={yilSonu === null ? '–' : sayi(yilSonu)} />
				{yilSonu === null ? null : (
					<Text className="mt-1 text-sm text-bone/90">
						{dersGecildi(kademe, yilSonu, d2)
							? 'Bu dersten geçme puanına ulaşıyorsun.'
							: "Bu derste yıl sonu puanı 50'nin altında kalıyor."}
					</Text>
				)}
			</SonucPaneli>
		</View>
	);
}

function NotGrubu({
	alan,
	baslik,
	etiket,
	degerler,
	setDegerler,
}: Readonly<{
	alan: string;
	baslik: string;
	etiket: string;
	degerler: string[];
	setDegerler: (values: string[]) => void;
}>) {
	return (
		<View className="gap-2">
			<Text className="font-display text-sm text-foreground">{baslik}</Text>
			<View className="flex-row flex-wrap gap-2">
				{degerler.map((value, index) => (
					<SayiAlani
						key={index}
						className="w-[31%]"
						alan={`${alan}-${index + 1}`}
						label={`${index + 1}. ${etiket}`}
						value={value}
						onChange={(next) => setDegerler(degerler.map((v, i) => (i === index ? next : v)))}
						max={100}
						ondalik
						placeholder="–"
					/>
				))}
			</View>
		</View>
	);
}
