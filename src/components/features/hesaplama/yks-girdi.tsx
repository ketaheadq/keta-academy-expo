import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { sayi } from '@/lib/hesaplama/bicim';
import { type CevapGirdisi, dersNetleri } from '@/lib/hesaplama/girdi';
import { YKS_YANLIS_BOLEN, type YksTest } from '@/lib/hesaplama/yks';
import { KartBasligi, KartKutusu, SecimGrubu } from './alanlar';
import { type CevapFormu, DersSatiri, TemizleDugmesi } from './cevap-girdisi';

export function yksNetleri(testler: readonly YksTest[], girdi: CevapGirdisi) {
	return dersNetleri(
		testler.flatMap((test) => test.dersler),
		girdi,
		YKS_YANLIS_BOLEN,
	);
}

export function testNeti(test: YksTest, dersNet: Record<string, number>) {
	return test.dersler.reduce((acc, ders) => acc + (dersNet[ders.id] ?? 0), 0);
}

/** The switch between exam sessions (TYT, AYT, …). */
export function OturumSecici<T extends string>({
	oturumlar,
	oturum,
	onChange,
}: Readonly<{ oturumlar: readonly T[]; oturum: T; onChange: (oturum: T) => void }>) {
	return (
		<SecimGrubu
			alan="oturum"
			etiket="Oturum"
			secenekler={oturumlar.map((item) => ({ deger: item, ad: item }))}
			deger={oturum}
			onChange={onChange}
		/>
	);
}

/** The card with a correct and a wrong box and the net for every subject of one session. */
export function YksGirisFormu({
	testler,
	form,
	dersNet,
	hatalar,
	ust,
}: Readonly<{
	testler: readonly YksTest[];
	form: CevapFormu;
	dersNet: Record<string, number>;
	hatalar: Set<string>;
	ust?: ReactNode;
}>) {
	const gecerli = hatalar.size === 0;
	return (
		<KartKutusu className="gap-6">
			{ust}
			{testler.map((test) => (
				<View key={test.id} className="gap-3">
					<View className="flex-row items-baseline justify-between gap-3">
						<View className="flex-1">
							<KartBasligi metin={test.ad} />
						</View>
						<Text className="text-sm font-semibold text-muted-foreground">
							{gecerli ? sayi(testNeti(test, dersNet)) : '–'} net
						</Text>
					</View>
					{test.dersler.map((ders) => (
						<DersSatiri
							key={ders.id}
							ders={ders}
							altBilgi={`${ders.soru} soru`}
							form={form}
							net={dersNet[ders.id]}
							hata={
								hatalar.has(ders.id)
									? `${ders.ad} bölümünde ${ders.soru} soru var; doğru ve yanlış toplamı bunu geçemez.`
									: null
							}
						/>
					))}
				</View>
			))}
			<TemizleDugmesi onPress={form.temizle} />
		</KartKutusu>
	);
}
