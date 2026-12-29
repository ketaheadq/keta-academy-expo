import { useEffect } from 'react';
import { type DimensionValue, StyleSheet, View } from 'react-native';
import Animated, {
	Easing,
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withDelay,
	withRepeat,
	withTiming,
} from 'react-native-reanimated';
import Svg from 'react-native-svg';
import { PenPath } from '@/components/shared/pen';
import { BRAND, useThemeColors } from '@/lib/theme';

type Doodle = {
	d: string;
	length: number;
	size: number;
	top: DimensionValue;
	left?: number;
	right?: number;
	amber?: boolean;
};

/** The website's school doodles, the ones that fit in a phone's margins. */
const DOODLES: Doodle[] = [
	{
		d: 'M24 5 L29 19 L44 19 L32 28 L37 43 L24 34 L11 43 L16 28 L4 19 L19 19 Z',
		length: 153,
		size: 26,
		top: -24,
		left: 6,
		amber: true,
	},
	{
		d: 'M24 24 C28 20 32 28 24 31 C14 34 10 20 22 14 C36 8 46 26 36 38',
		length: 80,
		size: 28,
		top: -22,
		right: 16,
	},
	{ d: 'M4 27 L11 24 L19 42 L29 8 L46 8', length: 80, size: 28, top: 38, left: 8 },
	{
		d: 'M6 16 C14 10 34 13 42 10 M18 14 C18 26 16 36 10 40 M30 13 C29 26 28 40 38 38',
		length: 96,
		size: 28,
		top: 38,
		right: 8,
		amber: true,
	},
];

/**
 * Times each doodle drifts there or back: about 15 seconds in all. The home tab stays mounted, so
 * an endless drift would keep the phone drawing on every other screen too. Even, to end in place.
 */
const DRIFTS = 6;

/** School doodles around the home headline: drawn in pen one after another, then drifting. */
export function Doodles() {
	return (
		<View
			pointerEvents="none"
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			aria-hidden
			style={StyleSheet.absoluteFill}
		>
			{DOODLES.map((doodle, index) => (
				<Drifting key={doodle.d} doodle={doodle} index={index} />
			))}
		</View>
	);
}

function Drifting({ doodle, index }: Readonly<{ doodle: Doodle; index: number }>) {
	const colors = useThemeColors();
	const reduceMotion = useReducedMotion();
	const drift = useSharedValue(0);

	useEffect(() => {
		if (reduceMotion) return;
		drift.value = withDelay(
			2000,
			withRepeat(
				withTiming(1, {
					duration: 2500 + (index % 3) * 500,
					easing: Easing.inOut(Easing.ease),
				}),
				DRIFTS,
				true,
			),
		);
	}, [drift, index, reduceMotion]);

	const style = useAnimatedStyle(() => ({
		transform: [{ translateY: drift.value * -8 }, { rotate: `${drift.value * 7}deg` }],
	}));
	const { size, top, left, right } = doodle;
	return (
		<Animated.View style={[styles.doodle, { width: size, height: size, top, left, right }, style]}>
			<Svg width="100%" height="100%" viewBox="0 0 48 48">
				<PenPath
					d={doodle.d}
					length={doodle.length}
					delay={500 + index * 180}
					duration={800}
					stroke={doodle.amber ? BRAND.lime : colors.primary}
					strokeWidth={3.5}
				/>
			</Svg>
		</Animated.View>
	);
}

const styles = StyleSheet.create({ doodle: { position: 'absolute', opacity: 0.6 } });
