import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { memo, useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { sayi } from '@/lib/hesaplama/bicim';
import { sayiOku } from '@/lib/hesaplama/girdi';
import {
	filtrele,
	ILLER,
	ilceler,
	LISE_TURLERI,
	LISE_TURU_ADI,
	type LiseProgrami,
	type LiseTuru,
	liseleriAyir,
} from '@/lib/hesaplama/lise-yuzdelik';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';
import {
	KartBasligi,
	KartKutusu,
	MetinDugmesi,
	OnayKutusu,
	SayiAlani,
	SecimCipi,
	SecimGrubu,
	SonucPaneli,
} from './alanlar';
import { MetinBaglantisi } from './baglanti';

const ILK_GOSTERIM = 20;
const PARTI = 40;

const IL_SECENEKLERI = ILLER.map((il) => ({ deger: il.slug, ad: il.ad }));

function AlanEtiketi({ metin }: Readonly<{ metin: string }>) {
	return <Text className="text-xs font-semibold text-muted-foreground">{metin}</Text>;
}

function altSatir(program: LiseProgrami, yil: number): string | null {
	if (program.yuzdelik === null) return `${yil} verisi yok`;
	return program.kontenjan === null ? null : `${program.kontenjan} kontenjan`;
}

const ProgramSatiri = memo(function ProgramSatiri({
	program,
	yil,
	son,
}: Readonly<{ program: LiseProgrami; yil: number; son: boolean }>) {
	const ayrinti = [
		program.ilce,
		LISE_TURU_ADI[program.tur],
		program.alan,
		program.hazirlik ? 'Hazırlık + 4 yıl' : null,
		program.pansiyon ? 'Pansiyon var' : null,
		program.dil === 'İngilizce' ? null : program.dil,
	].filter(Boolean);
	return (
		<View
			accessible
			className={cn(
				'flex-row items-start justify-between gap-3 py-3',
				!son && 'border-b border-border',
			)}
		>
			<View className="flex-1">
				<Text className="text-base leading-snug font-semibold text-foreground">{program.ad}</Text>
				<Text className="mt-0.5 text-sm leading-snug text-muted-foreground">
					{ayrinti.join(' · ')}
				</Text>
			</View>
			<View className="items-end">
				<Text className="font-display text-lg text-foreground">
					{program.yuzdelik === null ? '–' : `%${sayi(program.yuzdelik)}`}
				</Text>
				<Text className="text-xs text-muted-foreground">{altSatir(program, yil)}</Text>
			</View>
		</View>
	);
});

/** "Hepsini göster" can add hundreds of rows, so they are mounted a batch per frame. */
function useParcaliGosterim(toplam: number) {
	const [hepsi, setHepsi] = useState(false);
	const [adet, setAdet] = useState(ILK_GOSTERIM);
	useEffect(() => {
		if (!hepsi || adet >= toplam) return;
		const kare = requestAnimationFrame(() => setAdet((onceki) => onceki + PARTI));
		return () => cancelAnimationFrame(kare);
	}, [hepsi, adet, toplam]);
	return { adet, hepsi, hepsiniGoster: () => setHepsi(true) };
}

function ProgramListesi({
	baslik,
	aciklama,
	programlar,
	yil,
}: Readonly<{
	baslik: string;
	aciklama: string;
	programlar: LiseProgrami[];
	yil: number;
}>) {
	const { adet, hepsi, hepsiniGoster } = useParcaliGosterim(programlar.length);
	if (programlar.length === 0) return null;
	const gorunen = programlar.slice(0, adet);
	return (
		<KartKutusu>
			<KartBasligi metin={baslik} ek={`(${programlar.length})`} />
			<Text className="mt-1 text-sm leading-relaxed text-muted-foreground">{aciklama}</Text>
			<View className="mt-2">
				{gorunen.map((program, index) => (
					<ProgramSatiri
						key={program.kod}
						program={program}
						yil={yil}
						son={index === gorunen.length - 1}
					/>
				))}
			</View>
			{!hepsi && programlar.length > gorunen.length ? (
				<MetinDugmesi onPress={hepsiniGoster} metin={`Hepsini göster (${programlar.length})`} />
			) : null}
		</KartKutusu>
	);
}

const TUM_ILCELER = 'Tüm ilçeler';

/** The district filter: closed it shows the choice, open it lists every district of the province. */
function IlceSecici({
	secenekler,
	ilce,
	onChange,
}: Readonly<{
	secenekler: readonly string[];
	ilce: string | null;
	onChange: (ilce: string | null) => void;
}>) {
	const [acik, setAcik] = useState(false);
	const colors = useThemeColors();
	const Ok = acik ? ChevronUp : ChevronDown;
	const sec = (deger: string | null) => {
		onChange(deger);
		setAcik(false);
	};
	return (
		<View className="gap-1.5">
			<AlanEtiketi metin="İlçe" />
			<Pressable
				testID="hesap-ilce"
				accessibilityRole="button"
				accessibilityLabel={`İlçe: ${ilce ?? TUM_ILCELER}`}
				accessibilityState={{ expanded: acik }}
				aria-expanded={acik}
				onPress={() => setAcik((onceki) => !onceki)}
				className="h-12 flex-row items-center justify-between rounded-xl border border-input bg-background px-3 active:bg-muted"
			>
				<Text className="text-base text-foreground">{ilce ?? TUM_ILCELER}</Text>
				<Ok size={18} color={colors.mutedForeground} />
			</Pressable>
			{acik ? (
				<View
					accessibilityRole="radiogroup"
					accessibilityLabel="İlçe"
					className="mt-1 flex-row flex-wrap gap-2"
				>
					<SecimCipi label={TUM_ILCELER} secili={ilce === null} onPress={() => sec(null)} />
					{secenekler.map((item) => (
						<SecimCipi key={item} label={item} secili={ilce === item} onPress={() => sec(item)} />
					))}
				</View>
			) : null}
		</View>
	);
}

export function LiseTahmini() {
	const [ilSlug, setIlSlug] = useState(ILLER[0].slug);
	const [yuzdelikMetni, setYuzdelikMetni] = useState('');
	const [turler, setTurler] = useState<LiseTuru[]>([...LISE_TURLERI]);
	const [ilce, setIlce] = useState<string | null>(null);
	const [pansiyon, setPansiyon] = useState(false);

	const il = ILLER.find((item) => item.slug === ilSlug) ?? ILLER[0];
	const ilceSecenekleri = useMemo(() => ilceler(il.programlar), [il]);
	const yuzdelik = sayiOku(yuzdelikMetni);
	const gecerli = Number.isFinite(yuzdelik) && yuzdelik > 0 && yuzdelik <= 100;

	const sonuc = useMemo(() => {
		if (!gecerli) return null;
		return liseleriAyir(filtrele(il.programlar, { turler, ilce, pansiyon }), yuzdelik);
	}, [gecerli, il, turler, ilce, pansiyon, yuzdelik]);

	const turDegistir = (tur: LiseTuru) =>
		setTurler((prev) => (prev.includes(tur) ? prev.filter((t) => t !== tur) : [...prev, tur]));

	return (
		<View className="gap-5">
			<KartKutusu className="gap-4">
				<View className="gap-1.5">
					<AlanEtiketi metin="İl" />
					<SecimGrubu
						alan="il"
						etiket="İl"
						secenekler={IL_SECENEKLERI}
						deger={ilSlug}
						onChange={(slug) => {
							setIlSlug(slug);
							setIlce(null);
						}}
					/>
				</View>
				<SayiAlani
					alan="yuzdelik"
					label="Yüzdelik dilimin (%)"
					value={yuzdelikMetni}
					onChange={setYuzdelikMetni}
					max={100}
					ondalik
					placeholder="Örn. 7,5"
					invalid={yuzdelikMetni !== '' && !gecerli}
				/>
				<IlceSecici key={ilSlug} secenekler={ilceSecenekleri} ilce={ilce} onChange={setIlce} />
				<OnayKutusu
					alan="pansiyon"
					label="Yalnızca pansiyonu olanlar"
					checked={pansiyon}
					onChange={setPansiyon}
				/>
				<View className="gap-2">
					<AlanEtiketi metin="Okul türü" />
					<View className="flex-row flex-wrap gap-2">
						{LISE_TURLERI.map((tur) => (
							<SecimCipi
								key={tur}
								rol="checkbox"
								testID={`hesap-tur-${tur}`}
								label={LISE_TURU_ADI[tur]}
								secili={turler.includes(tur)}
								onPress={() => turDegistir(tur)}
							/>
						))}
					</View>
				</View>
			</KartKutusu>

			<SonucPaneli
				etiket={`${il.ad}: ${il.yil} sınırının içinde kalan program`}
				deger={sonuc ? String(sonuc.icinde.length) : '–'}
				altBilgi={
					sonuc
						? `Sınıra yakın ${sonuc.yakin.length} program daha var. ${il.yil} yerleştirme verisiyle yapılmış bir karşılaştırmadır, yerleşme garantisi değildir.`
						: 'Yüzdelik dilimini gir; okulların geçen yılki en düşük yüzdelikleriyle karşılaştıralım.'
				}
			/>

			{sonuc ? (
				<>
					<ProgramListesi
						baslik={`${il.yil} sınırının içinde`}
						aciklama={`${il.yil}'te bu programlara yerleşen son öğrencinin yüzdeliği seninkiyle aynı ya da daha yüksekti. Sınıra en yakın olanlar üstte.`}
						programlar={sonuc.icinde}
						yil={il.yil}
					/>
					<ProgramListesi
						baslik="Sınıra yakın"
						aciklama={`${il.yil}'te bu programların sınırı senin yüzdeliğinden biraz daha iyiydi. Sınırlar her yıl değiştiği için tercih listesinde yer verilebilir.`}
						programlar={sonuc.yakin}
						yil={il.yil}
					/>
					<ProgramListesi
						baslik={`${il.yil} verisi olmayanlar`}
						aciklama="Bu programlar geçen yıl öğrenci almadı ya da rehberde yüzdeliği yazmıyor."
						programlar={sonuc.verisiz}
						yil={il.yil}
					/>
				</>
			) : null}

			<Text className="text-sm leading-relaxed text-muted-foreground">
				Kaynak: <MetinBaglantisi href={il.kaynakUrl} metin={il.kaynak} /> ({il.yil} en düşük
				yüzdelik dilimleri).
			</Text>
		</View>
	);
}
