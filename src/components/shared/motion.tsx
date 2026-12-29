import { BookOpen } from 'lucide-react-native';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import { type StyleProp, Text, View, type ViewStyle } from 'react-native';
import Animated, {
	Easing,
	type EasingFunction,
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withDelay,
	withRepeat,
	withTiming,
} from 'react-native-reanimated';
import { useThemeColors } from '@/lib/theme';
import { formatNumberTR } from '@/lib/utils';

const SETTLE = Easing.out(Easing.cubic);
/** Goes a little past the end and comes back. */
const OVERSHOOT = Easing.bezierFn(0.34, 1.56, 0.64, 1);

/** False while the splash still covers the app, so entrances that matter wait until it is gone. */
export const AppOpened = createContext(true);

/** 0 → 1 once, when the component appears. Already 1 with reduced motion or without `play`. */
export function useEntrance({
	delay = 0,
	duration,
	easing = SETTLE,
	play = true,
}: Readonly<{
	delay?: number;
	duration: number;
	/** Pass a constant from outside the component: a new function starts the entrance again. */
	easing?: EasingFunction;
	play?: boolean;
}>) {
	const still = useReducedMotion() || !play;
	const opened = useContext(AppOpened);
	const progress = useSharedValue(still ? 1 : 0);

	useEffect(() => {
		if (still) progress.value = 1;
		else if (opened) progress.value = withDelay(delay, withTiming(1, { duration, easing }));
	}, [delay, duration, easing, opened, progress, still]);

	return progress;
}

export function Reveal({
	children,
	delay = 0,
	distance = 14,
	from = 'below',
	style,
}: Readonly<{
	children: ReactNode;
	delay?: number;
	distance?: number;
	/** "right" and "left" follow the direction of moving between questions. */
	from?: 'below' | 'right' | 'left';
	style?: StyleProp<ViewStyle>;
}>) {
	const reduceMotion = useReducedMotion();
	const progress = useSharedValue(reduceMotion ? 1 : 0);

	useEffect(() => {
		progress.value = reduceMotion
			? 1
			: withDelay(delay, withTiming(1, { duration: 440, easing: Easing.out(Easing.cubic) }));
	}, [delay, progress, reduceMotion]);

	const animatedStyle = useAnimatedStyle(() => {
		const offset = (1 - progress.value) * distance;
		return {
			opacity: progress.value,
			transform: [
				{ translateX: from === 'below' ? 0 : offset * (from === 'left' ? -1 : 1) },
				{ translateY: from === 'below' ? offset : 0 },
			],
		};
	});

	return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}

/** A small part of a screen (an icon, a badge) that jumps into place. */
export function Pop({
	children,
	delay = 0,
	turn = -14,
}: Readonly<{
	children: ReactNode;
	delay?: number;
	/** Degrees it turns while it lands. */
	turn?: number;
}>) {
	const progress = useEntrance({ delay, duration: 500, easing: OVERSHOOT });
	const style = useAnimatedStyle(() => ({
		opacity: Math.min(1, progress.value * 3),
		transform: [{ scale: progress.value }, { rotate: `${(1 - progress.value) * turn}deg` }],
	}));
	return <Animated.View style={style}>{children}</Animated.View>;
}

/** Gives a figure a short bounce every time `value` changes. */
export function Bump({ value, children }: Readonly<{ value: string; children: ReactNode }>) {
	const reduceMotion = useReducedMotion();
	const scale = useSharedValue(1);

	useEffect(() => {
		if (reduceMotion || !value) return;
		scale.value = 0.86;
		scale.value = withTiming(1, { duration: 350, easing: OVERSHOOT });
	}, [reduceMotion, scale, value]);

	const style = useAnimatedStyle(() => ({
		alignSelf: 'flex-start',
		transformOrigin: 'left bottom',
		transform: [{ scale: scale.value }],
	}));
	return <Animated.View style={style}>{children}</Animated.View>;
}

const COUNT_MS = 1100;

/** Counts from zero to `value`. The parent carries the final number for screen readers. */
export function CountUp({ value, className }: Readonly<{ value: number; className?: string }>) {
	const reduceMotion = useReducedMotion();
	const opened = useContext(AppOpened);
	const [progress, setProgress] = useState(0);

	useEffect(() => {
		if (reduceMotion || !opened) return;
		let start: number | null = null;
		let frame = requestAnimationFrame(function step(now) {
			start ??= now;
			const next = Math.min(1, (now - start) / COUNT_MS);
			setProgress(next);
			if (next < 1) frame = requestAnimationFrame(step);
		});
		return () => cancelAnimationFrame(frame);
	}, [opened, reduceMotion]);

	const shown = value * (1 - (1 - progress) ** 3);
	const counting = Number.isInteger(value)
		? String(Math.round(shown))
		: shown.toFixed(2).replace('.', ',');
	return (
		<Text className={className} style={{ fontVariant: ['tabular-nums'] }}>
			{reduceMotion || progress === 1 ? formatNumberTR(value) : counting}
		</Text>
	);
}

export function AnimatedProgress({
	progress,
	className = 'h-2',
	trackClassName = 'bg-muted',
	tone = 'primary',
	color: requestedColor,
	accessibilityLabel = 'İlerleme',
}: Readonly<{
	progress: number;
	className?: string;
	trackClassName?: string;
	tone?: 'primary' | 'success';
	color?: string;
	accessibilityLabel?: string;
}>) {
	const colors = useThemeColors();
	const reduceMotion = useReducedMotion();
	const color = requestedColor ?? (tone === 'success' ? colors.success : colors.primary);
	const width = useSharedValue(0);
	const normalizedProgress = Number.isFinite(progress) ? Math.max(0, Math.min(100, progress)) : 0;

	useEffect(() => {
		const next = normalizedProgress;
		width.value = reduceMotion
			? next
			: withTiming(next, { duration: 650, easing: Easing.out(Easing.cubic) });
	}, [normalizedProgress, reduceMotion, width]);

	const style = useAnimatedStyle(
		() => ({
			width: `${width.value}%`,
			height: '100%',
			borderRadius: 999,
			backgroundColor: color,
		}),
		[color],
	);

	return (
		<View
			className={`${className} overflow-hidden rounded-full ${trackClassName}`}
			accessibilityRole="progressbar"
			accessibilityLabel={accessibilityLabel}
			accessibilityValue={{ min: 0, max: 100, now: Math.round(normalizedProgress) }}
		>
			<Animated.View style={style} />
		</View>
	);
}

export function LearningLoader({
	label = 'Öğrenmeye hazırlanıyor...',
}: Readonly<{ label?: string }>) {
	const colors = useThemeColors();
	const reduceMotion = useReducedMotion();

	return (
		<View className="flex-1 items-center justify-center gap-5 px-8 py-20">
			<View className="size-20 items-center justify-center rounded-[24px] bg-violet">
				<BookOpen size={32} color="#ffffff" />
			</View>
			<View className="h-3 flex-row items-center gap-2">
				{[0, 1, 2].map((index) => (
					<LearningDot
						key={index}
						index={index}
						reduceMotion={reduceMotion}
						color={colors.primary}
					/>
				))}
			</View>
			<Text className="px-4 text-center text-sm font-medium text-muted-foreground">{label}</Text>
		</View>
	);
}

function LearningDot({
	index,
	reduceMotion,
	color,
}: Readonly<{
	index: number;
	reduceMotion: boolean;
	color: string;
}>) {
	const progress = useSharedValue(0.35);

	useEffect(() => {
		if (reduceMotion) {
			progress.value = 0.65;
			return;
		}
		progress.value = withDelay(
			index * 120,
			withRepeat(withTiming(1, { duration: 520, easing: Easing.inOut(Easing.quad) }), -1, true),
		);
	}, [index, progress, reduceMotion]);

	const style = useAnimatedStyle(() => ({
		opacity: progress.value,
		transform: [{ translateY: (1 - progress.value) * -5 }],
	}));

	return (
		<Animated.View
			style={[{ width: 7, height: 7, borderRadius: 999, backgroundColor: color }, style]}
		/>
	);
}

type ConfettiSpec = {
	x: number;
	delay: number;
	tone: 'accent' | 'primary' | 'info' | 'chart4';
	rotate: number;
};

const CONFETTI = [
	{ x: 22, delay: 0, tone: 'accent', rotate: 24 },
	{ x: 44, delay: 70, tone: 'primary', rotate: -18 },
	{ x: 66, delay: 30, tone: 'info', rotate: 38 },
	{ x: 88, delay: 110, tone: 'chart4', rotate: -28 },
	{ x: 34, delay: 150, tone: 'primary', rotate: 12 },
	{ x: 76, delay: 190, tone: 'accent', rotate: -36 },
] as const satisfies readonly ConfettiSpec[];

export function Celebration() {
	const colors = useThemeColors();
	const reduceMotion = useReducedMotion();
	if (reduceMotion) return null;

	return (
		<View pointerEvents="none" className="absolute inset-x-0 top-0 h-24 items-center">
			{CONFETTI.map((piece, index) => (
				<ConfettiPiece
					key={index}
					color={colors[piece.tone]}
					delay={piece.delay}
					rotate={piece.rotate}
					x={piece.x}
				/>
			))}
		</View>
	);
}

function ConfettiPiece({
	color,
	delay,
	rotate,
	x,
}: Readonly<{
	color: string;
	delay: number;
	rotate: number;
	x: number;
}>) {
	const progress = useSharedValue(0);

	useEffect(() => {
		progress.value = withDelay(
			delay,
			withTiming(1, { duration: 1250, easing: Easing.out(Easing.cubic) }),
		);
	}, [delay, progress]);

	const style = useAnimatedStyle(() => {
		const value = progress.value;
		return {
			opacity: value < 0.15 ? value / 0.15 : Math.max(0, 1 - (value - 0.65) / 0.35),
			transform: [
				{ translateY: -18 + value * 82 },
				{ rotate: `${rotate + value * 70}deg` },
				{ scale: 0.7 + Math.sin(value * Math.PI) * 0.45 },
			],
		};
	});

	return (
		<Animated.View
			style={[
				{
					position: 'absolute',
					top: 18,
					left: `${x}%`,
					width: x % 3 === 0 ? 10 : 7,
					height: 7,
					borderRadius: 3,
					backgroundColor: color,
				},
				style,
			]}
		/>
	);
}
