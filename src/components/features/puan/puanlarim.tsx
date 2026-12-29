import {
	Check,
	ChevronDown,
	ChevronUp,
	Flame,
	type LucideIcon,
	Sparkles,
} from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { DavetKarti } from '@/components/features/puan/davet-karti';
import { Pop } from '@/components/shared/motion';
import { Skeleton } from '@/components/shared/skeleton';
import { AYLIK_DAVET_SINIRI, HAFTALIK_HEDEF, PUAN, PUAN_ADI, type PuanOzeti } from '@/lib/puan';
import { useThemeColors } from '@/lib/theme';
import { cn, formatDateTR, formatNumberTR } from '@/lib/utils';
import { refreshPuan, usePuan } from '@/stores/puan-store';

const DAYS = [
	{ short: 'Pzt', name: 'Pazartesi' },
	{ short: 'Sal', name: 'Salı' },
	{ short: 'Çar', name: 'Çarşamba' },
	{ short: 'Per', name: 'Perşembe' },
	{ short: 'Cum', name: 'Cuma' },
	{ short: 'Cmt', name: 'Cumartesi' },
	{ short: 'Paz', name: 'Pazar' },
];

const RULES = [
	`Quizde ilk denemende her doğru: ${PUAN.quizDogru} puan`,
	`Quizi yeniden çözüp hepsini doğru yapmak: bir kez ${PUAN.quizDuzeltme} puan`,
	`Bir denemeyi ilk kez bitirmek: ${PUAN.deneme} puan (soruların en az %80'ini cevapla; netin puanı değiştirmez)`,
	`Davet ettiğin arkadaşın ilk quizini ya da denemesini bitirince: ikinize de ${PUAN.davet} puan (ayda en çok ${AYLIK_DAVET_SINIRI} arkadaş)`,
	'Bir de sürprizler var, onları okurken bulursun',
];

function goalText(done: number) {
	if (done >= HAFTALIK_HEDEF) return 'Bu haftanın hedefi tamam.';
	if (done === 0) return `Bu hafta ${HAFTALIK_HEDEF} ayrı günde quiz ya da deneme çöz.`;
	return `Hedefe ${HAFTALIK_HEDEF - done} gün kaldı. O gün bir quiz ya da deneme çözmen yeter.`;
}

/** "Derslerim": the week, the streak and the points, then the invitation. */
export function Puanlarim() {
	const { ozet, hata } = usePuan();
	if (hata && !ozet) {
		return (
			<View className="flex-row items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3">
				<Text className="flex-1 text-sm text-muted-foreground">Puanların şu an yüklenemedi.</Text>
				<Pressable onPress={refreshPuan} accessibilityRole="button" hitSlop={12}>
					<Text className="text-sm font-bold text-primary">Tekrar dene</Text>
				</Pressable>
			</View>
		);
	}
	if (!ozet) return <Skeleton className="h-64 rounded-3xl" />;
	return (
		<View className="gap-4">
			<Week ozet={ozet} />
			<DavetKarti davet={ozet.davet} />
		</View>
	);
}

function Badge({ icon: Icon, text }: Readonly<{ icon: LucideIcon; text: string }>) {
	const colors = useThemeColors();
	return (
		<View className="flex-row items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1.5">
			<Icon size={16} color={colors.accent} />
			<Text className="text-sm font-bold text-foreground">{text}</Text>
		</View>
	);
}

function Week({ ozet }: Readonly<{ ozet: PuanOzeti }>) {
	const colors = useThemeColors();
	const done = ozet.gunler.filter(Boolean).length;
	return (
		<View className="rounded-3xl border border-border bg-card p-5">
			<Text
				accessibilityRole="header"
				className="font-display text-lg tracking-tight text-foreground"
			>
				Bu hafta {Math.min(done, HAFTALIK_HEDEF)} / {HAFTALIK_HEDEF} gün
			</Text>
			<Text className="mt-0.5 text-sm text-muted-foreground">{goalText(done)}</Text>
			<View className="mt-3 flex-row flex-wrap gap-2">
				<Badge icon={Sparkles} text={`${formatNumberTR(ozet.toplam)} puan`} />
				{ozet.seri > 0 ? <Badge icon={Flame} text={`${ozet.seri} hafta`} /> : null}
			</View>

			<View className="mt-5 flex-row gap-1.5">
				{DAYS.map((day, index) => {
					const active = ozet.gunler[index];
					const today = index === ozet.bugun;
					return (
						<View
							key={day.short}
							accessible
							accessibilityLabel={`${day.name}: ${active ? 'tamam' : 'boş'}`}
							className="flex-1 items-center gap-1.5"
						>
							<View
								className={cn(
									'aspect-square w-full max-w-11 items-center justify-center rounded-full border-2',
									active ? 'border-accent bg-accent' : 'border-border',
									today && !active && 'border-dashed border-accent',
								)}
							>
								{active ? (
									<Pop delay={150 + index * 60}>
										<Check size={18} strokeWidth={3} color={colors.accentForeground} />
									</Pop>
								) : null}
							</View>
							<Text
								className={cn(
									'text-xs',
									today ? 'font-bold text-foreground' : 'text-muted-foreground',
								)}
							>
								{day.short}
							</Text>
						</View>
					);
				})}
			</View>

			{ozet.son.length > 0 ? (
				<View className="mt-5 border-t border-border">
					{ozet.son.map((row) => (
						<View
							key={`${row.tur}-${row.tarih}`}
							className="flex-row items-center gap-3 border-b border-border py-2.5"
						>
							<Text numberOfLines={1} className="flex-1 text-sm text-foreground">
								{PUAN_ADI[row.tur]}
							</Text>
							<Text className="text-sm text-muted-foreground">{formatDateTR(row.tarih)}</Text>
							<Text className="min-w-11 text-right text-sm font-bold text-foreground">
								+{row.puan}
							</Text>
						</View>
					))}
				</View>
			) : null}

			<Rules />
		</View>
	);
}

function Rules() {
	const colors = useThemeColors();
	const [open, setOpen] = useState(false);
	const Chevron = open ? ChevronUp : ChevronDown;
	return (
		<View className="mt-3">
			<Pressable
				onPress={() => setOpen((value) => !value)}
				accessibilityRole="button"
				accessibilityState={{ expanded: open }}
				className="min-h-11 flex-row items-center gap-1.5 active:opacity-70"
			>
				<Text className="text-sm font-semibold text-primary">Nasıl puan kazanırım?</Text>
				<Chevron size={16} color={colors.primary} />
			</Pressable>
			{open ? (
				<View className="gap-1.5">
					{RULES.map((rule) => (
						<View key={rule} className="flex-row gap-2">
							<Text className="text-sm leading-5 text-muted-foreground">•</Text>
							<Text className="flex-1 text-sm leading-5 text-muted-foreground">{rule}</Text>
						</View>
					))}
					<Text className="mt-1 text-sm leading-5 text-muted-foreground">
						Puanlar yalnızca sana görünür. Bir hafta {HAFTALIK_HEDEF} gün çalışınca serin uzar; gün
						kaçırmak seriyi bozmaz, haftayı kaçırmak bozar.
					</Text>
				</View>
			) : null}
		</View>
	);
}
