import { useEffect } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, {
	Easing,
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withRepeat,
	withTiming,
} from 'react-native-reanimated';
import { cn } from '@/lib/utils';

/** A quiet placeholder block that breathes while content loads; still under reduced motion. */
export function Skeleton({
	className,
	style,
}: Readonly<{
	className?: string;
	style?: StyleProp<ViewStyle>;
}>) {
	const reduceMotion = useReducedMotion();
	const pulse = useSharedValue(1);

	useEffect(() => {
		if (reduceMotion) return;
		pulse.value = withRepeat(
			withTiming(0.45, { duration: 900, easing: Easing.inOut(Easing.quad) }),
			-1,
			true,
		);
	}, [pulse, reduceMotion]);

	const animatedStyle = useAnimatedStyle(() => ({ opacity: pulse.value }));

	return (
		<Animated.View
			className={cn('rounded-lg bg-muted', className)}
			style={[style, animatedStyle]}
		/>
	);
}

/**
 * The outline of a list card while its data loads: an optional cover, a title, two lines
 * of text and the action bar. Matches `CourseCard` / `BlogCard` (with a cover) and
 * `DenemeCard` (without), so the list does not jump when the real cards arrive.
 */
export function CardSkeleton({ cover = false }: Readonly<{ cover?: boolean }>) {
	return (
		<View className="overflow-hidden rounded-[22px] border border-border bg-card">
			{cover ? <Skeleton className="aspect-video w-full rounded-none" /> : null}
			<View className="gap-3 p-5">
				{cover ? null : (
					<View className="flex-row gap-2">
						<Skeleton className="h-6 w-16 rounded-full" />
						<Skeleton className="h-6 w-20 rounded-full" />
					</View>
				)}
				<Skeleton className="h-5 w-3/4" />
				<Skeleton className="h-4 w-full" />
				<Skeleton className="h-4 w-1/2" />
				<Skeleton className="mt-1 h-11 w-full rounded-xl" />
			</View>
		</View>
	);
}

/** A column of card outlines, announced once as "loading" to screen readers. */
export function CardSkeletonList({
	count = 3,
	cover = false,
	label = 'Yükleniyor',
}: Readonly<{
	count?: number;
	cover?: boolean;
	label?: string;
}>) {
	return (
		<View
			accessible
			accessibilityRole="progressbar"
			accessibilityLabel={label}
			accessibilityState={{ busy: true }}
			className="gap-3"
		>
			{Array.from({ length: count }, (_, index) => (
				<CardSkeleton key={index} cover={cover} />
			))}
		</View>
	);
}
