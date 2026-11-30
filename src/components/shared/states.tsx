import type { LucideIcon } from 'lucide-react-native';
import { AlertTriangle, ArrowRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Eyebrow } from '@/components/shared/fx';
import { LearningLoader, Reveal } from '@/components/shared/motion';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';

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
	description,
	actionLabel,
	onAction,
}: {
	title: string;
	eyebrow?: string;
	description?: string;
	actionLabel?: string;
	onAction?: () => void;
}) {
	const colors = useThemeColors();
	return (
		<View className="mb-5 gap-3">
			{eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
			<View className="flex-row items-end justify-between gap-3">
				<View className="flex-1">
					<Text className="font-display-bold text-[22px] text-foreground leading-[27px] tracking-tight">
						{title}
					</Text>
				</View>
				{actionLabel && onAction ? (
					<Pressable
						onPress={onAction}
						className="flex-row items-center gap-1 rounded-full border border-border bg-card px-3.5 py-2 active:bg-muted"
					>
						<Text className="font-semibold text-foreground text-xs">{actionLabel}</Text>
						<ArrowRight size={13} color={colors.primary} />
					</Pressable>
				) : null}
			</View>
			{description ? (
				<Text className="text-muted-foreground text-sm leading-relaxed">{description}</Text>
			) : null}
		</View>
	);
}

/**
 * The top of an inner screen (the web `PageHeader`): a title, one line of context and
 * optional actions. Deliberately small, so the screen's own content starts high.
 */
export function PageTitle({
	title,
	highlight,
	description,
	children,
	className,
}: {
	title: string;
	/** Trailing part of the title, drawn in the primary blue. */
	highlight?: string;
	description?: string;
	/** Actions or chips under the description. */
	children?: ReactNode;
	className?: string;
}) {
	return (
		<View className={cn('gap-2 px-5 pt-5 pb-6', className)}>
			<Text className="font-display-bold text-[28px] text-foreground leading-[33px] tracking-tight">
				{title}
				{highlight ? <Text className="text-primary"> {highlight}</Text> : null}
			</Text>
			{description ? (
				<Text className="text-base text-muted-foreground leading-relaxed">{description}</Text>
			) : null}
			{children ? <View className="mt-3">{children}</View> : null}
		</View>
	);
}
