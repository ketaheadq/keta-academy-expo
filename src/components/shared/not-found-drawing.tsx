import { type ReactNode, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
	Easing,
	interpolate,
	type SharedValue,
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withDelay,
	withRepeat,
	withSequence,
	withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useEntrance } from '@/components/shared/motion';
import { PenPath } from '@/components/shared/pen';
import { selectionFeedback } from '@/lib/haptics';
import { BRAND, useThemeColors } from '@/lib/theme';

/** The drawing's own units: the website's 230×170 sheet, with room for the pencil on top. */
const VIEW = { x: 0, y: -45, width: 256, height: 215 };
const WIDTH = 270;
const UNIT = WIDTH / VIEW.width;
const VIEW_BOX = `${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`;
const EASE = Easing.inOut(Easing.ease);

/** How long the face smiles and looks at the finger after a tap. */
const HAPPY_MS = 1600;

const DIGITS = [
	{ d: 'M66 46 L44 98 L88 96 M78 70 L75 126', length: 157, delay: 100 },
	{ d: 'M118 46 C94 48 92 124 116 126 C142 126 143 48 118 46', length: 191, delay: 450 },
	{ d: 'M168 46 L148 98 L190 96 M180 70 L177 126', length: 154, delay: 800 },
];

/** The ring round the number as cubic curves: start, then control, control, end… */
const RING = [
	[112, 14],
	[40, 10],
	[6, 50],
	[10, 88],
	[14, 140],
	[80, 160],
	[128, 156],
	[190, 152],
	[226, 122],
	[220, 78],
	[214, 32],
	[160, 12],
	[92, 20],
] as const;
const RING_PATH = `M${RING[0].join(' ')} ${[1, 4, 7, 10]
	.map(
		(i) =>
			`C${RING.slice(i, i + 3)
				.flat()
				.join(' ')}`,
	)
	.join(' ')}`;

/** Points along the ring at equal distances, for the pencil that draws it. */
const TRIP = (() => {
	const fine: { x: number; y: number; at: number }[] = [];
	let at = 0;
	for (let curve = 0; curve < 4; curve++) {
		const p = RING.slice(curve * 3, curve * 3 + 4);
		for (let step = 0; step <= 40; step++) {
			const t = step / 40;
			const weights = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
			const x = weights.reduce((sum, weight, i) => sum + weight * p[i][0], 0);
			const y = weights.reduce((sum, weight, i) => sum + weight * p[i][1], 0);
			const last = fine.at(-1);
			if (last) at += Math.hypot(x - last.x, y - last.y);
			fine.push({ x, y, at });
		}
	}
	const stops = Array.from({ length: 33 }, (_, i) => i / 32);
	const points = stops.map((stop) => fine.find((point) => point.at >= stop * at) ?? fine[0]);
	return { length: Math.ceil(at), stops, x: points.map((p) => p.x), y: points.map((p) => p.y) };
})();

/** One transparent sheet of the drawing, so its content can move on its own. */
function Sheet({ children }: Readonly<{ children: ReactNode }>) {
	return (
		<Svg width="100%" height="100%" viewBox={VIEW_BOX} style={StyleSheet.absoluteFill}>
			{children}
		</Svg>
	);
}

/**
 * The not-found screen's drawing: a pencil writes 404 and circles it, and the zero has a face.
 * A tap makes the digits jump, and the face looks at the finger and smiles.
 */
export function NotFoundDrawing() {
	const colors = useThemeColors();
	const reduceMotion = useReducedMotion();
	const [happy, setHappy] = useState(false);
	const jump = useSharedValue(0);
	const lookX = useSharedValue(0);
	const lookY = useSharedValue(0);
	const face = useEntrance({ delay: 950, duration: 300 });
	const faceStyle = useAnimatedStyle(() => ({ opacity: face.value }));

	useEffect(() => {
		if (!happy) return;
		const timer = setTimeout(() => setHappy(false), HAPPY_MS);
		return () => clearTimeout(timer);
	}, [happy]);

	const greet = (x: number, y: number) => {
		selectionFeedback();
		setHappy(true);
		if (reduceMotion) return;
		const dx = x - (118 - VIEW.x) * UNIT;
		const dy = y - (79 - VIEW.y) * UNIT;
		const distance = Math.max(1, Math.hypot(dx, dy));
		const reach = Math.min(1, distance / 90) * 3.2 * UNIT;
		const glance = (to: number) =>
			withSequence(withTiming(to, { duration: 120 }), withDelay(HAPPY_MS, withTiming(0)));
		lookX.value = glance((dx / distance) * reach);
		lookY.value = glance((dy / distance) * reach);
		jump.value = 0;
		jump.value = withTiming(1, { duration: 780, easing: Easing.linear });
	};

	return (
		<Pressable
			accessibilityRole="image"
			accessibilityLabel="404"
			onPress={({ nativeEvent }) => greet(nativeEvent.locationX, nativeEvent.locationY)}
			style={{ width: WIDTH, height: VIEW.height * UNIT }}
		>
			{/* The drawing takes no touches itself, so a tap is measured from the whole sheet. */}
			<View pointerEvents="none" style={StyleSheet.absoluteFill}>
				{DIGITS.map((digit, index) => (
					<Jumping key={digit.d} jump={jump} index={index}>
						<Sheet>
							<PenPath
								d={digit.d}
								length={digit.length}
								delay={digit.delay}
								duration={400}
								stroke={colors.primary}
								strokeWidth={11}
							/>
						</Sheet>
						{index === 1 ? (
							<Animated.View style={[StyleSheet.absoluteFill, faceStyle]}>
								<Eyes x={lookX} y={lookY} color={colors.primary} />
								<Sheet>
									<Path
										d={
											happy
												? 'M111.5 93 C114 99.5 121.5 99.5 124 93'
												: 'M112.5 98 C115 94.5 120.5 94.5 123 98'
										}
										fill="none"
										stroke={colors.primary}
										strokeWidth={3}
										strokeLinecap="round"
									/>
								</Sheet>
							</Animated.View>
						) : null}
					</Jumping>
				))}
				<Sheet>
					<PenPath
						d={RING_PATH}
						length={TRIP.length}
						delay={1300}
						duration={1300}
						stroke={BRAND.lime}
						strokeWidth={5}
					/>
				</Sheet>
				<TravellingPencil />
			</View>
		</Pressable>
	);
}

/** A digit's sheet; the digits jump one after another while `jump` runs from 0 to 1. */
function Jumping({
	jump,
	index,
	children,
}: Readonly<{ jump: SharedValue<number>; index: number; children: ReactNode }>) {
	const style = useAnimatedStyle(() => {
		const time = Math.min(1, Math.max(0, (jump.value * 780 - index * 90) / 600));
		return { transform: [{ translateY: -16 * UNIT * Math.sin(Math.PI * time) }] };
	});
	return <Animated.View style={[StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
}

const EYE = 6 * UNIT;

function Eyes({
	x,
	y,
	color,
}: Readonly<{ x: SharedValue<number>; y: SharedValue<number>; color: string }>) {
	const reduceMotion = useReducedMotion();
	const open = useSharedValue(1);

	useEffect(() => {
		if (reduceMotion) return;
		open.value = withDelay(
			2500,
			withRepeat(
				withSequence(
					withTiming(0.1, { duration: 140 }),
					withTiming(1, { duration: 140 }),
					withDelay(3700, withTiming(1, { duration: 0 })),
				),
				-1,
			),
		);
	}, [open, reduceMotion]);

	const style = useAnimatedStyle(() => ({
		transform: [{ translateX: x.value }, { translateY: y.value }, { scaleY: open.value }],
	}));
	return [111.5, 124].map((center) => (
		<Animated.View
			key={center}
			style={[
				styles.eye,
				{
					left: (center - VIEW.x) * UNIT - EYE / 2,
					top: (79 - VIEW.y) * UNIT - EYE / 2,
					backgroundColor: color,
				},
				style,
			]}
		/>
	));
}

const PENCIL = { width: 40 * UNIT, height: 54 * UNIT };

/** Follows the ring while it is drawn, then rests at its end, nodding a little. */
function TravellingPencil() {
	const reduceMotion = useReducedMotion();
	const trip = useEntrance({ delay: 1300, duration: 1300, easing: EASE });
	const nod = useSharedValue(0);

	useEffect(() => {
		if (reduceMotion) return;
		nod.value = withDelay(
			2800,
			withRepeat(withTiming(9, { duration: 1200, easing: EASE }), -1, true),
		);
	}, [nod, reduceMotion]);

	const style = useAnimatedStyle(() => ({
		opacity: trip.value > 0 ? 1 : 0,
		// The tip is the box's bottom left corner.
		transformOrigin: 'left bottom',
		transform: [
			{ translateX: (interpolate(trip.value, TRIP.stops, TRIP.x) - VIEW.x) * UNIT },
			{
				translateY: (interpolate(trip.value, TRIP.stops, TRIP.y) - VIEW.y) * UNIT - PENCIL.height,
			},
			{ rotate: `${nod.value}deg` },
		],
	}));
	return (
		<Animated.View style={[styles.pencil, PENCIL, style]}>
			<Svg width="100%" height="100%" viewBox="-1 -53 40 54">
				<Path d="M0 0 L4 -13 L12 -8 Z" fill="#fde9c0" stroke={BRAND.ink} strokeWidth={1.5} />
				<Path d="M0 0 L1.5 -5 L4.6 -3 Z" fill={BRAND.ink} />
				<Path
					d="M4 -13 L24 -45 L32 -40 L12 -8 Z"
					fill={BRAND.lime}
					stroke={BRAND.ink}
					strokeWidth={1.5}
				/>
				<Path
					d="M24 -45 L27 -50 L35 -45 L32 -40 Z"
					fill={BRAND.coral}
					stroke={BRAND.ink}
					strokeWidth={1.5}
				/>
			</Svg>
		</Animated.View>
	);
}

const styles = StyleSheet.create({
	eye: { position: 'absolute', width: EYE, height: EYE, borderRadius: EYE / 2 },
	pencil: { position: 'absolute', left: 0, top: 0 },
});
