import { type ReactNode, useEffect, useId } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, {
	Easing,
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withRepeat,
	withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { BRAND } from '@/lib/theme';
import { cn } from '@/lib/utils';

/**
 * Surfaces shared by every screen, matching the web frontend's "Gece Mavisi" look:
 * calm paper backgrounds, plain cards with soft shadows, and an ink panel for the
 * few blocks that should stand out. No ambient glows, grids or monospace labels.
 */

/** Opaque screen background; used as every screen's layout. */
export function ScreenShell({ children }: Readonly<{ children: ReactNode }>) {
	return <View className="flex-1 bg-background">{children}</View>;
}

/** Soft, theme-independent card shadow (the web `--shadow-float`). */
export const SHADOW_FLOAT = {
	boxShadow: '0 1px 2px rgba(15,23,42,0.05), 0 16px 40px -24px rgba(15,23,42,0.3)',
} as const;

/**
 * Always-dark ink panel (hero blocks, the parents' section) in both themes, with a
 * faint blue light top-right and amber bottom-left, like the web `.console`.
 */
export function Console({
	children,
	className,
	contentClassName,
	style,
}: Readonly<{
	children: ReactNode;
	className?: string;
	contentClassName?: string;
	style?: StyleProp<ViewStyle>;
}>) {
	const uid = useId().replace(/:/g, '');
	return (
		<View
			className={cn('overflow-hidden rounded-3xl border border-bone/10 bg-ink', className)}
			style={style}
		>
			<Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%">
				<Defs>
					<RadialGradient id={`${uid}b`} cx="50%" cy="50%" r="50%">
						<Stop offset="0" stopColor={BRAND.lilac} stopOpacity={0.16} />
						<Stop offset="1" stopColor={BRAND.lilac} stopOpacity={0} />
					</RadialGradient>
					<RadialGradient id={`${uid}a`} cx="50%" cy="50%" r="50%">
						<Stop offset="0" stopColor={BRAND.lime} stopOpacity={0.09} />
						<Stop offset="1" stopColor={BRAND.lime} stopOpacity={0} />
					</RadialGradient>
				</Defs>
				<Rect x="35%" y="-40%" width="110%" height="100%" fill={`url(#${uid}b)`} />
				<Rect x="-45%" y="55%" width="100%" height="80%" fill={`url(#${uid}a)`} />
			</Svg>
			<View className={contentClassName}>{children}</View>
		</View>
	);
}

/** Small uppercase label with a blue → amber lead-in line (the web `.eyebrow`). */
export function Eyebrow({
	children,
	className,
	tone = 'muted',
}: Readonly<{
	children: ReactNode;
	className?: string;
	tone?: 'muted' | 'lime' | 'console';
}>) {
	return (
		<View className={cn('flex-row items-center gap-2', className)}>
			<View className="h-px w-4 bg-linear-to-r from-electric to-accent" />
			<Text
				className={cn(
					'font-mono text-[11px] tracking-[0.9px] uppercase',
					tone === 'lime' && 'text-lime',
					tone === 'console' && 'text-lilac',
					tone === 'muted' && 'text-muted-foreground',
				)}
			>
				{children}
			</Text>
		</View>
	);
}

/** Pulsing amber status dot. */
export function SignalDot({ size = 8 }: Readonly<{ size?: number }>) {
	const reduceMotion = useReducedMotion();
	const pulse = useSharedValue(0);

	useEffect(() => {
		if (reduceMotion) return;
		pulse.value = withRepeat(
			withTiming(1, { duration: 2400, easing: Easing.out(Easing.cubic) }),
			-1,
		);
	}, [pulse, reduceMotion]);

	const ring = useAnimatedStyle(() => ({
		opacity: 0.6 * (1 - pulse.value),
		transform: [{ scale: 1 + pulse.value * 1.8 }],
	}));

	return (
		<View style={{ width: size, height: size }}>
			<Animated.View
				style={[StyleSheet.absoluteFill, { borderRadius: size, backgroundColor: BRAND.lime }, ring]}
			/>
			<View
				style={{ width: size, height: size, borderRadius: size, backgroundColor: BRAND.lime }}
			/>
		</View>
	);
}
