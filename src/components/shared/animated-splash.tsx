import { useEffect } from 'react';
import { type DimensionValue, Image, StyleSheet, Text, View } from 'react-native';
import Animated, {
	Easing,
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withDelay,
	withRepeat,
	withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const splashIcon = require('@/assets/images/splash.png');

const PARTICLES = [
	{ left: '12%', top: '28%', size: 5, delay: 0, duration: 2400, driftX: 10, driftY: -24 },
	{ left: '21%', top: '18%', size: 3, delay: 420, duration: 2800, driftX: -8, driftY: -20 },
	{ left: '34%', top: '14%', size: 4, delay: 180, duration: 2500, driftX: 12, driftY: -18 },
	{ left: '72%', top: '20%', size: 6, delay: 520, duration: 3000, driftX: -12, driftY: -26 },
	{ left: '84%', top: '31%', size: 3, delay: 260, duration: 2300, driftX: 8, driftY: -22 },
	{ left: '89%', top: '54%', size: 5, delay: 720, duration: 2900, driftX: -10, driftY: -20 },
	{ left: '78%', top: '73%', size: 4, delay: 120, duration: 2600, driftX: 12, driftY: -24 },
	{ left: '63%', top: '82%', size: 3, delay: 560, duration: 3100, driftX: -8, driftY: -18 },
	{ left: '39%', top: '84%', size: 5, delay: 320, duration: 2700, driftX: 10, driftY: -22 },
	{ left: '22%', top: '75%', size: 4, delay: 680, duration: 3000, driftX: -12, driftY: -20 },
	{ left: '10%', top: '59%', size: 3, delay: 220, duration: 2500, driftX: 8, driftY: -24 },
	{ left: '28%', top: '36%', size: 3, delay: 820, duration: 3200, driftX: -6, driftY: -16 },
	{ left: '69%', top: '39%', size: 4, delay: 80, duration: 2800, driftX: 8, driftY: -20 },
	{ left: '58%', top: '25%', size: 3, delay: 480, duration: 2400, driftX: -8, driftY: -18 },
	{ left: '44%', top: '12%', size: 4, delay: 620, duration: 3000, driftX: 6, driftY: -22 },
	{ left: '15%', top: '43%', size: 4, delay: 360, duration: 2700, driftX: 10, driftY: -20 },
] as const;

export function AnimatedSplash({
	ready,
	onFinish,
}: Readonly<{ ready: boolean; onFinish: () => void }>) {
	const reduceMotion = useReducedMotion();
	const opacity = useSharedValue(1);
	const copyOpacity = useSharedValue(reduceMotion ? 1 : 0);
	const copyTranslateY = useSharedValue(reduceMotion ? 0 : 10);

	useEffect(() => {
		if (reduceMotion) {
			copyOpacity.value = 1;
			copyTranslateY.value = 0;
			return;
		}
		copyOpacity.value = withDelay(220, withTiming(1, { duration: 480 }));
		copyTranslateY.value = withDelay(
			220,
			withTiming(0, { duration: 480, easing: Easing.out(Easing.cubic) }),
		);
	}, [copyOpacity, copyTranslateY, reduceMotion]);

	useEffect(() => {
		if (!ready) return;
		opacity.value = withDelay(
			reduceMotion ? 180 : 850,
			withTiming(0, { duration: reduceMotion ? 0 : 360 }, (finished) => {
				'worklet';
				if (finished) scheduleOnRN(onFinish);
			}),
		);
	}, [onFinish, opacity, ready, reduceMotion]);

	const screenStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
	const copyStyle = useAnimatedStyle(() => ({
		opacity: copyOpacity.value,
		transform: [{ translateY: copyTranslateY.value }],
	}));

	return (
		<Animated.View
			accessible
			accessibilityLabel="KetaLearn açılıyor"
			accessibilityViewIsModal
			aria-modal
			style={[styles.screen, screenStyle]}
		>
			<ParticleField reduceMotion={reduceMotion} />
			<View pointerEvents="none" style={styles.orbits}>
				<OrbitRing
					reduceMotion={reduceMotion}
					width={330}
					height={126}
					delay={120}
					duration={8200}
					color="rgba(143, 168, 255, 0.22)"
				/>
				<OrbitRing
					reduceMotion={reduceMotion}
					width={286}
					height={286}
					duration={11200}
					reverse
					delay={380}
					initialRotation={38}
					color="rgba(245, 165, 36, 0.14)"
				/>
				<PulseRing reduceMotion={reduceMotion} />
			</View>

			<Image
				source={splashIcon}
				accessibilityLabel="KetaLearn logosu"
				resizeMode="contain"
				style={styles.icon}
			/>

			<Animated.View style={[styles.copy, copyStyle]}>
				<Text className="font-display-bold text-2xl tracking-tight text-bone">KetaLearn</Text>
				<Text className="mt-2 text-base text-bone/55">Ücretsiz dersler ve denemeler.</Text>
				<View className="mt-7 h-1 w-12 overflow-hidden rounded-full bg-white/10">
					<LoadingLine reduceMotion={reduceMotion} />
				</View>
			</Animated.View>
		</Animated.View>
	);
}

function ParticleField({ reduceMotion }: Readonly<{ reduceMotion: boolean }>) {
	return (
		<View pointerEvents="none" style={StyleSheet.absoluteFill}>
			{PARTICLES.map((particle, index) => (
				<Particle key={index} {...particle} reduceMotion={reduceMotion} />
			))}
		</View>
	);
}

function Particle({
	left,
	top,
	size,
	delay,
	duration,
	driftX,
	driftY,
	reduceMotion,
}: Readonly<{
	left: DimensionValue;
	top: DimensionValue;
	size: number;
	delay: number;
	duration: number;
	driftX: number;
	driftY: number;
	reduceMotion: boolean;
}>) {
	const progress = useSharedValue(0);

	useEffect(() => {
		if (reduceMotion) return;
		progress.value = withDelay(
			delay + 140,
			withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.quad) }), -1, true),
		);
	}, [delay, duration, progress, reduceMotion]);

	const style = useAnimatedStyle(() => ({
		opacity: reduceMotion ? 0.28 : progress.value * 0.55,
		transform: [
			{ translateX: reduceMotion ? 0 : Math.sin(progress.value * Math.PI * 2) * driftX },
			{ translateY: reduceMotion ? 0 : progress.value * driftY },
			{ scale: reduceMotion ? 1 : 0.7 + progress.value * 0.55 },
		],
	}));

	return (
		<Animated.View
			style={[
				{
					position: 'absolute',
					left,
					top,
					width: size,
					height: size,
					borderRadius: size / 2,
					backgroundColor: size >= 5 ? '#f5a524' : '#8fa8ff',
				},
				style,
			]}
		/>
	);
}

function OrbitRing({
	reduceMotion,
	reverse = false,
	delay = 0,
	initialRotation = 0,
	width,
	height,
	duration,
	color,
}: Readonly<{
	reduceMotion: boolean;
	reverse?: boolean;
	delay?: number;
	initialRotation?: number;
	width: number;
	height: number;
	duration: number;
	color: string;
}>) {
	const rotation = useSharedValue(initialRotation);
	const ringOpacity = useSharedValue(reduceMotion ? 1 : 0);

	useEffect(() => {
		if (reduceMotion) return;
		ringOpacity.value = withDelay(delay, withTiming(1, { duration: 260 }));
		rotation.value = withRepeat(
			withDelay(
				delay,
				withTiming(initialRotation + (reverse ? -360 : 360), {
					duration,
					easing: Easing.linear,
				}),
			),
			-1,
		);
	}, [delay, duration, initialRotation, reduceMotion, reverse, ringOpacity, rotation]);

	const style = useAnimatedStyle(() => ({
		opacity: ringOpacity.value,
		borderColor: color,
		transform: [{ rotate: `${rotation.value}deg` }],
	}));

	return (
		<Animated.View
			style={[
				{
					position: 'absolute',
					left: '50%',
					top: '50%',
					width,
					height,
					marginLeft: -width / 2,
					marginTop: -height / 2,
					borderWidth: 1,
					borderRadius: 999,
				},
				style,
			]}
		/>
	);
}

function PulseRing({ reduceMotion }: Readonly<{ reduceMotion: boolean }>) {
	const progress = useSharedValue(0);

	useEffect(() => {
		if (reduceMotion) return;
		progress.value = withDelay(
			140,
			withRepeat(withTiming(1, { duration: 2600, easing: Easing.out(Easing.quad) }), -1),
		);
	}, [progress, reduceMotion]);

	const style = useAnimatedStyle(() => ({
		opacity: reduceMotion ? 0.1 : 0.16 * (1 - progress.value) * Math.min(progress.value * 8, 1),
		transform: [{ scale: reduceMotion ? 1 : 0.82 + progress.value * 0.42 }],
	}));

	return (
		<Animated.View
			style={[
				{
					position: 'absolute',
					left: '50%',
					top: '50%',
					width: 236,
					height: 236,
					marginLeft: -118,
					marginTop: -118,
					borderWidth: 1,
					borderColor: '#8fa8ff',
					borderRadius: 999,
				},
				style,
			]}
		/>
	);
}

function LoadingLine({ reduceMotion }: Readonly<{ reduceMotion: boolean }>) {
	const progress = useSharedValue(0);

	useEffect(() => {
		if (reduceMotion) {
			progress.value = 1;
			return;
		}
		progress.value = withRepeat(
			withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }),
			-1,
			true,
		);
	}, [progress, reduceMotion]);

	const style = useAnimatedStyle(() => ({
		width: `${progress.value * 100}%`,
		height: '100%',
		backgroundColor: '#f5a524',
		borderRadius: 999,
	}));

	return <Animated.View style={style} />;
}

const styles = StyleSheet.create({
	screen: {
		position: 'absolute',
		inset: 0,
		zIndex: 100,
		alignItems: 'center',
		justifyContent: 'center',
		overflow: 'hidden',
		backgroundColor: '#0f172a',
	},
	orbits: {
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
	},
	icon: { width: 120, height: 120 },
	copy: {
		position: 'absolute',
		top: '61%',
		left: 0,
		right: 0,
		alignItems: 'center',
	},
});
