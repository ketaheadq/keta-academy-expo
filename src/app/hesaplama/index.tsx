import { Stack } from 'expo-router';
import { ArrowUpRight } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { MetinBaglantisi, useSayfaAc } from '@/components/features/hesaplama/baglanti';
import { BolumBasligi } from '@/components/features/hesaplama/hesaplama-sayfasi';
import { SHADOW_FLOAT } from '@/components/shared/fx';
import { Pop, Reveal } from '@/components/shared/motion';
import { PageTitle } from '@/components/shared/states';
import {
	ARACLAR,
	type Arac,
	aracPath,
	DENEMELER_HREF,
	YAZILI_SORULARI_HREF,
} from '@/lib/hesaplama/araclar';
import { useThemeColors } from '@/lib/theme';

const GRUPLAR = [
	{ grup: 'LGS', baslik: 'LGS' },
	{ grup: 'YKS', baslik: 'YKS: TYT ve AYT' },
	{ grup: 'Okul', baslik: 'Okul notları' },
] as const;

export default function HesaplamaScreen() {
	return (
		<>
			<Stack.Screen options={{ title: 'Hesaplama Araçları' }} />
			<ScrollView
				className="flex-1"
				contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
				keyboardShouldPersistTaps="handled"
			>
				<Reveal>
					<PageTitle
						title="Hesaplama araçları"
						description="Netini, LGS puanını, OBP'ni ve karne ortalamanı saniyeler içinde hesapla. Hepsi ücretsiz, kayıt gerekmez."
						className="px-0 pt-1 pb-0"
					/>
				</Reveal>

				{GRUPLAR.map(({ grup, baslik }, index) => (
					<Reveal key={grup} delay={60 * (index + 1)}>
						<View className="mt-8">
							<BolumBasligi metin={baslik} />
							<View className="gap-3">
								{ARACLAR.filter((arac) => arac.grup === grup).map((arac, sira) => (
									<AracKarti key={arac.slug} arac={arac} delay={60 * (index + 1) + 110 * sira} />
								))}
							</View>
						</View>
					</Reveal>
				))}

				<Text className="mt-8 text-sm leading-relaxed text-muted-foreground">
					Araçlar MEB ve ÖSYM'nin yayımladığı kurallara göre hesap yapar; puan tahminleri
					yaklaşıktır. Netlerini gerçek bir sınavla ölçmek için{' '}
					<MetinBaglantisi href={DENEMELER_HREF} metin="deneme sınavlarını" /> ve{' '}
					<MetinBaglantisi href={YAZILI_SORULARI_HREF} metin="yazılı sorularını" /> online
					çözebilirsin.
				</Text>
			</ScrollView>
		</>
	);
}

function AracKarti({ arac, delay }: Readonly<{ arac: Arac; delay: number }>) {
	const colors = useThemeColors();
	const sayfaAc = useSayfaAc();
	return (
		<Pressable
			testID={`hesap-arac-${arac.slug}`}
			accessibilityRole="link"
			accessibilityLabel={`${arac.baslik}. ${arac.ozet}`}
			onPress={() => sayfaAc(aracPath(arac.slug))}
			className="rounded-3xl border border-border bg-card p-5 active:bg-muted"
			style={SHADOW_FLOAT}
		>
			<View className="flex-row items-start justify-between gap-3">
				<Text className="flex-1 font-display text-[17px] leading-snug tracking-tight text-foreground">
					{arac.baslik}
				</Text>
				<Pop delay={delay} turn={-90}>
					<ArrowUpRight size={18} color={colors.mutedForeground} />
				</Pop>
			</View>
			<Text className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{arac.ozet}</Text>
		</Pressable>
	);
}
