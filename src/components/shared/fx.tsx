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
import Svg, { Defs, Line, RadialGradient, Rect, Stop } from 'react-native-svg';
import { BRAND, useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';

/**
 * Visual effects shared by every screen: the same "holographic lab" language as
 * the web frontend (aurora glow over a faint grid, always-dark console panels,
 * gradient hairline borders), built from react-native-svg and Uniwind gradients
 * so it renders identically on iOS, Android and web.
 */

/** Parses "rgba(r,g,b,a)" into a hex colour and opacity for SVG stops. */
function rgba(value: string): { color: string; opacity: number } {
	const match = value.match(/rgba?\(([^)]+)\)/);
	if (!match) return { color: value, opacity: 1 };
	const [r, g, b, a = '1'] = match[1].split(',').map((part) => part.trim());
	const hex = [r, g, b].map((n) => Number(n).toString(16).padStart(2, '0')).join('');
	return { color: `#${hex}`, opacity: Number(a) };
}

function Glow({ id, color, opacity }: { id: string; color: string; opacity: number }) {
	return (
		<RadialGradient id={id} cx="50%" cy="50%" r="50%">
			<Stop offset="0" stopColor={color} stopOpacity={opacity} />
			<Stop offset="1" stopColor={color} stopOpacity={0} />
		</RadialGradient>
	);
}

/** Slowly drifting aurora of lime, violet and coral over a lab grid. */
export function Aurora({ grid = true }: { grid?: boolean }) {
	const colors = useThemeColors();
	const reduceMotion = useReducedMotion();
	const uid = useId().replace(/:/g, '');
	const drift = useSharedValue(0);

	useEffect(() => {
		if (reduceMotion) return;
		drift.value = withRepeat(
			withTiming(1, { duration: 14000, easing: Easing.inOut(Easing.sin) }),
			-1,
			true,
		);
	}, [drift, reduceMotion]);

	const driftStyle = useAnimatedStyle(() => ({
		transform: [{ translateX: (drift.value - 0.5) * 36 }, { translateY: (0.5 - drift.value) * 28 }],
	}));

	const [lime, violet, coral] = colors.aurora.map(rgba);

	return (
		<View pointerEvents="none" style={StyleSheet.absoluteFill}>
			<Animated.View style={[styles.auroraLayer, driftStyle]}>
				<Svg width="100%" height="100%">
					<Defs>
						<Glow id={`${uid}a`} {...lime} />
						<Glow id={`${uid}b`} {...violet} />
						<Glow id={`${uid}c`} {...coral} />
					</Defs>
					<Rect x="-25%" y="-12%" width="85%" height="45%" fill={`url(#${uid}a)`} />
					<Rect x="45%" y="-6%" width="85%" height="50%" fill={`url(#${uid}b)`} />
					<Rect x="20%" y="68%" width="90%" height="45%" fill={`url(#${uid}c)`} />
				</Svg>
			</Animated.View>
			{grid ? <GridLines color={colors.gridLine} /> : null}
		</View>
	);
}

/** Faint 48px lab grid that fades out towards the bottom of the screen. */
function GridLines({
	color,
	step = 48,
	rows = 9,
}: {
	color: string;
	step?: number;
	rows?: number;
}) {
	const uid = useId().replace(/:/g, '');
	return (
		<Svg style={StyleSheet.absoluteFill} width="100%" height={step * rows}>
			<Defs>
				<RadialGradient id={`${uid}fade`} cx="50%" cy="0%" rx="80%" ry="100%">
					<Stop offset="0" stopColor="#fff" stopOpacity={1} />
					<Stop offset="1" stopColor="#fff" stopOpacity={0} />
				</RadialGradient>
			</Defs>
			{Array.from({ length: rows }, (_, i) => (
				<Line
					key={`h${i}`}
					x1="0"
					x2="100%"
					y1={i * step}
					y2={i * step}
					stroke={color}
					strokeWidth={1}
					strokeOpacity={1 - i / rows}
				/>
			))}
			{Array.from({ length: 12 }, (_, i) => (
				<Line
					key={`v${i}`}
					x1={i * step}
					x2={i * step}
					y1="0"
					y2={step * rows}
					stroke={color}
					strokeWidth={1}
					strokeOpacity={0.7}
				/>
			))}
		</Svg>
	);
}

/** Opaque screen background with the ambient aurora; used as every screen's layout. */
export function ScreenShell({ children }: { children: ReactNode }) {
	return (
		<View className="flex-1 overflow-hidden bg-background">
			<Aurora />
			{children}
		</View>
	);
}

/**
 * Always-dark "console" surface (hero, feature blocks) in both themes, with a
 * violet glow top-right, a lime glow bottom-left and a gradient hairline edge.
 */
export function Console({
	children,
	className,
	contentClassName,
	style,
}: {
	children: ReactNode;
	className?: string;
	contentClassName?: string;
	style?: StyleProp<ViewStyle>;
}) {
	const uid = useId().replace(/:/g, '');
	return (
		<HoloBorder className={className} style={style}>
			<View className="overflow-hidden rounded-[27px] bg-ink">
				<Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%">
					<Defs>
						<Glow id={`${uid}v`} color={BRAND.violet} opacity={0.45} />
						<Glow id={`${uid}l`} color={BRAND.lime} opacity={0.22} />
					</Defs>
					<Rect x="35%" y="-35%" width="100%" height="90%" fill={`url(#${uid}v)`} />
					<Rect x="-45%" y="55%" width="100%" height="80%" fill={`url(#${uid}l)`} />
				</Svg>
				<GridLines color="rgba(247,249,242,0.05)" step={40} rows={8} />
				<View className={contentClassName}>{children}</View>
			</View>
		</HoloBorder>
	);
}

/** 1px gradient edge (violet → lime → coral) around rounded content. */
export function HoloBorder({
	children,
	className,
	style,
	radius = 'rounded-[28px]',
}: {
	children: ReactNode;
	className?: string;
	style?: StyleProp<ViewStyle>;
	radius?: string;
}) {
	return (
		<View
			className={cn(
				'bg-linear-to-br from-violet/70 via-lime/80 to-coral/60 p-px',
				radius,
				className,
			)}
			style={style}
		>
			{children}
		</View>
	);
}

/** Mono, letter-spaced label with a gradient lead-in line (matches the web `.eyebrow`). */
export function Eyebrow({
	children,
	className,
	tone = 'muted',
}: {
	children: ReactNode;
	className?: string;
	tone?: 'muted' | 'lime' | 'console';
}) {
	return (
		<View className={cn('flex-row items-center gap-2', className)}>
			<View className="h-px w-4 bg-linear-to-r from-violet to-lime" />
			<Text
				className={cn(
					'font-mono text-[10px] uppercase tracking-[2.2px]',
					tone === 'lime' && 'text-lime',
					tone === 'console' && 'text-bone/60',
					tone === 'muted' && 'text-muted-foreground',
				)}
			>
				{children}
			</Text>
		</View>
	);
}

/** Pulsing lime status dot. */
export function SignalDot({ size = 8 }: { size?: number }) {
	const reduceMotion = useReducedMotion();
	const pulse = useSharedValue(0);

	useEffect(() => {
		if (reduceMotion) return;
		pulse.value = withRepeat(
			withTiming(1, { duration: 1200, easing: Easing.out(Easing.quad) }),
			-1,
		);
	}, [pulse, reduceMotion]);

	const ring = useAnimatedStyle(() => ({
		opacity: 0.6 * (1 - pulse.value),
		transform: [{ scale: 1 + pulse.value * 1.6 }],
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

const styles = StyleSheet.create({
	auroraLayer: {
		...StyleSheet.absoluteFillObject,
		top: -40,
		bottom: -40,
		left: -40,
		right: -40,
	},
});
