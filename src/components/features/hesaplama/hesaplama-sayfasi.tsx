import { Stack } from 'expo-router';
import { ArrowRight, Info } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { FaqAccordion, type FaqItem } from '@/components/shared/faq-accordion';
import { Console } from '@/components/shared/fx';
import { Reveal } from '@/components/shared/motion';
import { PageTitle } from '@/components/shared/states';
import { ARACLAR, type AracSlug, aracPath, getArac } from '@/lib/hesaplama/araclar';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { useSayfaAc } from './baglanti';

export function BolumBasligi({ metin }: Readonly<{ metin: string }>) {
	return (
		<Text
			accessibilityRole="header"
			className="mb-3 font-display-bold text-[22px] leading-[27px] tracking-tight text-foreground"
		>
			{metin}
		</Text>
	);
}

/** One block of explanation under the calculator. */
export function Bolum({ baslik, children }: Readonly<{ baslik: string; children: ReactNode }>) {
	return (
		<View className="mt-10">
			<BolumBasligi metin={baslik} />
			<View className="gap-3">{children}</View>
		</View>
	);
}

/** Classes of a paragraph inside a `Bolum`. */
export const PARAGRAF = 'text-base leading-relaxed text-foreground/85';

/** A small table: the first column takes the free width, the others share `sutun`'s width. */
export function Tablo({
	basliklar,
	satirlar,
	sutun,
}: Readonly<{
	basliklar: readonly string[];
	satirlar: readonly (readonly string[])[];
	sutun: string;
}>) {
	return (
		<View>
			{[basliklar, ...satirlar].map((hucreler, satir) => (
				<View
					key={hucreler[0]}
					accessible
					accessibilityLabel={hucreler
						.map((hucre, i) => (satir > 0 && i > 0 ? `${basliklar[i]} ${hucre}` : hucre))
						.join(', ')}
					className={cn(
						'flex-row items-center gap-2 py-2.5',
						satir < satirlar.length && 'border-b border-border',
					)}
				>
					{hucreler.map((hucre, i) => (
						<Text
							key={basliklar[i]}
							className={cn(
								'text-sm text-foreground',
								i === 0 ? 'flex-1' : sutun,
								satir === 0 && 'font-semibold',
							)}
						>
							{hucre}
						</Text>
					))}
				</View>
			))}
		</View>
	);
}

/**
 * The frame every calculator screen shares: title, the tool, a note that results are estimates,
 * the screen's own text, its questions, and links onwards.
 */
export function HesaplamaSayfasi({
	slug,
	hesaplayici,
	children,
	sss,
	uyari,
	cta,
}: Readonly<{
	slug: AracSlug;
	hesaplayici: ReactNode;
	children: ReactNode;
	sss: FaqItem[];
	uyari: string;
	cta: { metin: string; href: string; etiket: string };
}>) {
	const arac = getArac(slug);
	const colors = useThemeColors();
	const sayfaAc = useSayfaAc();

	return (
		<>
			<Stack.Screen options={{ title: arac.ad }} />
			<ScrollView
				className="flex-1"
				contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
				keyboardShouldPersistTaps="handled"
				automaticallyAdjustKeyboardInsets
			>
				<Reveal>
					<PageTitle title={arac.baslik} description={arac.ozet} className="px-0 pt-1 pb-5" />
				</Reveal>

				<Reveal delay={60}>{hesaplayici}</Reveal>

				<View className="mt-6 flex-row gap-2">
					<Info size={16} color={colors.mutedForeground} style={{ marginTop: 3 }} />
					<Text className="flex-1 text-sm leading-relaxed text-muted-foreground">{uyari}</Text>
				</View>

				{children}

				<View className="mt-10">
					<BolumBasligi metin="Sık sorulan sorular" />
					<FaqAccordion items={sss} />
				</View>

				<Console className="mt-10" contentClassName="gap-4 p-5">
					<Text className="text-lg leading-snug font-semibold text-bone">{cta.metin}</Text>
					<Pressable
						testID="hesap-cta"
						onPress={() => sayfaAc(cta.href)}
						accessibilityRole="link"
						className="flex-row items-center justify-center gap-2 rounded-xl bg-violet py-3.5 active:opacity-90"
					>
						<Text className="text-sm font-bold text-white">{cta.etiket}</Text>
						<ArrowRight size={16} color="#ffffff" />
					</Pressable>
				</Console>

				<View className="mt-10">
					<BolumBasligi metin="Diğer hesaplama araçları" />
					<View className="flex-row flex-wrap gap-2">
						{ARACLAR.filter((diger) => diger.slug !== slug).map((diger) => (
							<Pressable
								key={diger.slug}
								onPress={() => sayfaAc(aracPath(diger.slug))}
								accessibilityRole="link"
								className="rounded-full border border-border bg-card px-4 py-2.5 active:bg-muted"
							>
								<Text className="text-sm font-medium text-foreground">{diger.ad}</Text>
							</Pressable>
						))}
					</View>
				</View>
			</ScrollView>
		</>
	);
}
