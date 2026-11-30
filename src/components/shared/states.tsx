import type { LucideIcon } from 'lucide-react-native';
import { AlertTriangle, ArrowRight } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { Eyebrow } from '@/components/shared/fx';
import { LearningLoader, Reveal } from '@/components/shared/motion';
import { useThemeColors } from '@/lib/theme';

export function LoadingState({ label = 'Yükleniyor...' }: { label?: string }) {
	return <LearningLoader label={label} />;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
	const colors = useThemeColors();
	return (
		<Reveal style={{ flex: 1 }}>
			<View className="flex-1 items-center justify-center gap-3 px-8 py-20">
				<View className="size-16 items-center justify-center rounded-3xl border border-destructive/30 bg-destructive/10">
					<AlertTriangle size={30} color={colors.destructive} />
				</View>
				<Text className="text-center font-semibold text-foreground text-lg">Bir hata oluştu</Text>
				<Text className="text-center text-muted-foreground text-sm">{message}</Text>
				{onRetry ? (
					<Pressable
						onPress={onRetry}
						className="mt-2 rounded-full bg-primary px-6 py-3 active:bg-primary/90"
					>
						<Text className="font-bold text-primary-foreground text-sm">Tekrar Dene</Text>
					</Pressable>
				) : null}
			</View>
		</Reveal>
	);
}

export function EmptyState({
	icon: Icon,
	title,
	description,
	actionLabel,
	onAction,
}: {
	icon?: LucideIcon;
	title: string;
	description?: string;
	actionLabel?: string;
	onAction?: () => void;
}) {
	const colors = useThemeColors();
	return (
		<Reveal>
			<View className="items-center gap-3 px-8 py-16">
				{Icon ? (
					<View className="size-16 items-center justify-center rounded-3xl border border-border bg-card">
						<Icon size={28} color={colors.primary} />
					</View>
				) : null}
				<Text className="text-center font-bold text-foreground text-lg">{title}</Text>
				{description ? (
					<Text className="text-center text-muted-foreground text-sm">{description}</Text>
				) : null}
				{actionLabel && onAction ? (
					<Pressable
						onPress={onAction}
						className="mt-2 rounded-full bg-primary px-6 py-3 active:bg-primary/90"
					>
						<Text className="font-bold text-primary-foreground text-sm">{actionLabel}</Text>
					</Pressable>
				) : null}
			</View>
		</Reveal>
	);
}

export function SectionHeading({
	title,
	eyebrow,
	actionLabel,
	onAction,
}: {
	title: string;
	eyebrow?: string;
	actionLabel?: string;
	onAction?: () => void;
}) {
	const colors = useThemeColors();
	return (
		<View className="mb-4 flex-row items-end justify-between gap-3">
			<View className="flex-1 gap-2">
				{eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
				<Text className="font-display text-foreground text-lg tracking-tight">{title}</Text>
			</View>
			{actionLabel && onAction ? (
				<Pressable
					onPress={onAction}
					className="flex-row items-center gap-1 rounded-full border border-border bg-card px-3.5 py-2 active:bg-muted"
				>
					<Text className="font-semibold text-foreground text-xs">{actionLabel}</Text>
					<ArrowRight size={13} color={colors.electric} />
				</Pressable>
			) : null}
		</View>
	);
}
