import { RotateCcw } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { sayi } from '@/lib/hesaplama/bicim';
import type { CevapAlani, CevapGirdisi } from '@/lib/hesaplama/girdi';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { HataMetni, SayiAlani } from './alanlar';

/** The typed answers, a setter for one box, and a way to clear them all. */
export function useCevapGirdisi() {
	const [girdi, setGirdi] = useState<CevapGirdisi>({});
	const guncelle = (id: string, alan: CevapAlani, value: string) =>
		setGirdi((prev) => ({
			...prev,
			[id]: { dogru: prev[id]?.dogru ?? '', yanlis: prev[id]?.yanlis ?? '', [alan]: value },
		}));
	return { girdi, guncelle, temizle: () => setGirdi({}) };
}

export type CevapFormu = ReturnType<typeof useCevapGirdisi>;

/** One subject: a correct and a wrong box, and its net. */
export function DersSatiri({
	ders,
	altBilgi,
	form,
	net,
	hata,
}: Readonly<{
	ders: { id: string; ad: string; soru: number };
	altBilgi: string;
	form: CevapFormu;
	net: number;
	/** Shown when the counts exceed the subject's questions. */
	hata: string | null;
}>) {
	const alan = (tur: CevapAlani, label: string) => (
		<SayiAlani
			className="w-14"
			alan={`${ders.id}-${tur}`}
			label={label}
			erisimEtiketi={`${ders.ad}: ${label}`}
			value={form.girdi[ders.id]?.[tur] ?? ''}
			onChange={(value) => form.guncelle(ders.id, tur, value)}
			max={ders.soru}
			invalid={hata !== null}
		/>
	);
	const netMetni = hata === null ? sayi(net) : '–';
	return (
		<View className="gap-1.5">
			<View className="flex-row items-end gap-2">
				<View className="min-h-12 flex-1 justify-center">
					<Text className="text-sm leading-snug font-semibold text-foreground">{ders.ad}</Text>
					<Text className="text-xs text-muted-foreground">{altBilgi}</Text>
				</View>
				{alan('dogru', 'Doğru')}
				{alan('yanlis', 'Yanlış')}
				<View
					accessible
					accessibilityLabel={`${ders.ad} neti: ${netMetni}`}
					className="w-14 gap-1.5"
				>
					<Text className="text-xs font-semibold text-muted-foreground">Net</Text>
					<View className="h-12 items-center justify-center rounded-xl bg-muted">
						<Text
							numberOfLines={1}
							adjustsFontSizeToFit
							className="text-base font-bold text-foreground"
						>
							{netMetni}
						</Text>
					</View>
				</View>
			</View>
			{hata === null ? null : <HataMetni metin={hata} />}
		</View>
	);
}

export function TemizleDugmesi({
	onPress,
	disabled = false,
}: Readonly<{ onPress: () => void; disabled?: boolean }>) {
	const colors = useThemeColors();
	return (
		<Pressable
			testID="hesap-temizle"
			accessibilityRole="button"
			accessibilityState={{ disabled }}
			disabled={disabled}
			onPress={onPress}
			className={cn(
				'min-h-11 flex-row items-center gap-2 self-start rounded-full px-3 active:bg-muted',
				disabled && 'opacity-50',
			)}
		>
			<RotateCcw size={16} color={colors.foreground} />
			<Text className="text-sm font-semibold text-foreground">Temizle</Text>
		</Pressable>
	);
}
