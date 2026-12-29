import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps } from 'react-native-reanimated';
import Svg, { Path, type PathProps, Rect } from 'react-native-svg';
import { useEntrance } from '@/components/shared/motion';
import { BRAND, useThemeColors } from '@/lib/theme';

/**
 * Pen-on-paper touches, as on the website (its `.pen-draw`): a line that draws itself once and
 * then stays. With reduced motion every line is simply there.
 */

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const PEN = Easing.inOut(Easing.ease);

/** Pen circle on a 40×40 sheet, as around a letter on a paper exam. */
const RING = 'M23 3 C11 1 2 9 3 21 C4 32 13 38 22 37 C32 36 39 28 37 18 C36 9 28 2 17 4';
const RING_LENGTH = 115;

export function PenPath({
	length,
	delay = 0,
	duration = 600,
	play = true,
	...path
}: Readonly<
	Omit<PathProps, 'd'> & {
		d: string;
		/** Length of the line in the drawing's own units (`getTotalLength()`), rounded up. */
		length: number;
		delay?: number;
		duration?: number;
		/** False shows the finished line at once. */
		play?: boolean;
	}
>) {
	const progress = useEntrance({ delay, duration, easing: PEN, play });
	const animatedProps = useAnimatedProps(() => ({
		strokeDashoffset: length * (1 - progress.value),
		// A round line end would show as a dot before the line starts.
		strokeOpacity: progress.value > 0 ? 1 : 0,
	}));
	return (
		<AnimatedPath
			fill="none"
			strokeLinecap="round"
			strokeLinejoin="round"
			strokeDasharray={[length, length]}
			{...path}
			animatedProps={animatedProps}
		/>
	);
}

/** Amber pen circle around its parent, 6 px outside it; the parent must not clip. */
export function PenRing({ play }: Readonly<{ play: boolean }>) {
	return (
		<View pointerEvents="none" style={styles.ring}>
			<Svg width="100%" height="100%" viewBox="0 0 40 40">
				<PenPath
					d={RING}
					length={RING_LENGTH}
					duration={400}
					play={play}
					stroke={BRAND.lime}
					strokeWidth={2.5}
				/>
			</Svg>
		</View>
	);
}

const FRAME_RADIUS = 22;
const FRAME_STROKE = 2.5;

/** A pen line that runs once around a `rounded-[22px]` card and fades: exam cards. */
export function PenFrame({
	index = 0,
	children,
}: Readonly<{ index?: number; children: ReactNode }>) {
	const [size, setSize] = useState<{ width: number; height: number } | null>(null);
	return (
		<View
			onLayout={({ nativeEvent: { layout } }) => {
				const { width, height } = layout;
				// A screen kept hidden under another one reports an empty size on web.
				if (!width || !height) return;
				setSize((now) => (now?.width === width && now.height === height ? now : { width, height }));
			}}
		>
			{children}
			{size ? <FrameLine {...size} delay={(index % 3) * 130} /> : null}
		</View>
	);
}

function FrameLine({
	width,
	height,
	delay,
}: Readonly<{ width: number; height: number; delay: number }>) {
	const colors = useThemeColors();
	const progress = useEntrance({ delay, duration: 1100, easing: PEN });
	const inset = FRAME_STROKE / 2;
	const w = width - FRAME_STROKE;
	const h = height - FRAME_STROKE;
	const length = Math.ceil(2 * (w + h) - (8 - 2 * Math.PI) * FRAME_RADIUS);
	const animatedProps = useAnimatedProps(() => ({
		strokeDashoffset: length * (1 - Math.min(1, progress.value / 0.7)),
		strokeOpacity: progress.value > 0 ? Math.min(1, (1 - progress.value) / 0.3) : 0,
	}));
	return (
		<Svg pointerEvents="none" width={width} height={height} style={StyleSheet.absoluteFill}>
			<AnimatedRect
				x={inset}
				y={inset}
				width={w}
				height={h}
				rx={FRAME_RADIUS}
				fill="none"
				stroke={colors.primary}
				strokeWidth={FRAME_STROKE}
				strokeDasharray={[length, length]}
				animatedProps={animatedProps}
			/>
		</Svg>
	);
}

const styles = StyleSheet.create({
	ring: { position: 'absolute', top: -6, right: -6, bottom: -6, left: -6 },
});
