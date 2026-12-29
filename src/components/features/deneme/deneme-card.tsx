import { ArrowRight, Clock, FileQuestion, Users } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { SHADOW_FLOAT } from '@/components/shared/fx';
import { Reveal } from '@/components/shared/motion';
import { PenFrame } from '@/components/shared/pen';
import { type DenemeSummary, SINAV_TURU_LABEL } from '@/lib/deneme';
import { useThemeColors } from '@/lib/theme';
import { cn, formatNumberTR } from '@/lib/utils';

export function DenemeCard({
	deneme,
	index = 0,
	onPress,
}: Readonly<{
	deneme: DenemeSummary;
	/** Place in the list: the cards' pen lines start one after another. */
	index?: number;
	onPress: () => void;
}>) {
	const colors = useThemeColors();
	return (
		<Reveal>
			<PenFrame index={index}>
				<Pressable
					testID="exam-card"
					onPress={onPress}
					accessibilityRole="button"
					accessibilityLabel={`${deneme.baslik}. Ücretsiz çöz`}
					className="rounded-[22px] border border-border bg-card p-5 active:bg-muted"
					style={SHADOW_FLOAT}
				>
					<View className="mb-3 flex-row flex-wrap gap-2">
						<Badge label={SINAV_TURU_LABEL[deneme.sinavTuru]} tone="blue" />
						{deneme.sinif ? <Badge label={deneme.sinif.title} /> : null}
						{deneme.ders ? <Badge label={deneme.ders.title} tone="outline" /> : null}
					</View>

					<Text className="font-display text-[17px] leading-snug tracking-tight text-foreground">
						{deneme.baslik}
					</Text>
					{deneme.aciklama ? (
						<Text className="mt-2 text-sm text-muted-foreground" numberOfLines={2}>
							{deneme.aciklama}
						</Text>
					) : null}

					<View className="mt-4 flex-row flex-wrap items-center gap-3">
						<View className="flex-row items-center gap-1">
							<FileQuestion size={14} color={colors.mutedForeground} />
							<Text className="text-xs text-muted-foreground">{deneme.soruSayisi} soru</Text>
						</View>
						<View className="flex-row items-center gap-1">
							<Clock size={14} color={colors.mutedForeground} />
							<Text className="text-xs text-muted-foreground">{deneme.sureDakika} dk</Text>
						</View>
						{deneme.cozenSayisi !== null ? (
							<View className="flex-row items-center gap-1">
								<Users size={14} color={colors.mutedForeground} />
								<Text className="text-xs text-muted-foreground">
									{formatNumberTR(deneme.cozenSayisi)} öğrenci çözdü
								</Text>
							</View>
						) : null}
					</View>

					<View className="mt-5 flex-row items-center justify-between border-t border-border pt-4">
						<Text className="text-sm font-semibold text-foreground">Ücretsiz çöz</Text>
						<View className="flex-row items-center gap-1.5 rounded-full bg-primary px-3.5 py-2">
							<Text className="text-xs font-semibold text-primary-foreground">Başla</Text>
							<ArrowRight size={14} color={colors.primaryForeground} />
						</View>
					</View>
				</Pressable>
			</PenFrame>
		</Reveal>
	);
}

function Badge({
	label,
	tone = 'slate',
}: Readonly<{ label: string; tone?: 'slate' | 'blue' | 'outline' }>) {
	return (
		<View
			className={cn(
				'rounded-full border px-2.5 py-1',
				tone === 'blue' && 'border-electric/30 bg-electric/10',
				tone === 'outline' && 'border-border bg-card',
				tone === 'slate' && 'border-border bg-muted',
			)}
		>
			<Text
				className={cn(
					'text-[11px] font-semibold',
					tone === 'blue' ? 'text-electric' : 'text-muted-foreground',
				)}
			>
				{label}
			</Text>
		</View>
	);
}
