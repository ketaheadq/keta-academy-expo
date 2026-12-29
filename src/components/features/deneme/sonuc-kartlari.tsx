import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { CountUp, Reveal, useEntrance } from '@/components/shared/motion';
import { PenPath } from '@/components/shared/pen';
import type { SonucOzeti } from '@/lib/deneme';
import { BRAND, useThemeColors } from '@/lib/theme';
import { cn, formatNumberTR } from '@/lib/utils';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const RING_RADIUS = 43;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const SHINE = Easing.inOut(Easing.ease);

/** The net and the right, wrong and blank counts, two by two; they play one after another. */
export function SonucKartlari({ result }: Readonly<{ result: SonucOzeti }>) {
	const total = result.soruSayisi;
	return (
		<View className="mt-4 gap-3">
			<View className="flex-row gap-3">
				<NetKarti net={result.net} oran={total > 0 ? Math.max(0, result.net / total) : 0} />
				<SayiKarti tur="dogru" value={result.dogru} total={total} />
			</View>
			<View className="flex-row gap-3">
				<SayiKarti tur="yanlis" value={result.yanlis} total={total} />
				<SayiKarti tur="bos" value={result.bos} total={total} />
			</View>
		</View>
	);
}

const CARD = 'flex-1 items-center justify-center overflow-hidden rounded-xl p-4';

/** The net, inside a ring filled as far as its share of the questions (`oran`, 0-1). */
function NetKarti({ net, oran }: Readonly<{ net: number; oran: number }>) {
	const colors = useThemeColors();
	const fill = useEntrance({ delay: 300, duration: 1100 });
	const shine = useEntrance({ delay: 1300, duration: 900, easing: SHINE });
	const ring = useAnimatedProps(() => ({
		strokeDashoffset: RING_LENGTH * (1 - oran * fill.value),
	}));
	const shineStyle = useAnimatedStyle(() => ({
		opacity: shine.value > 0 && shine.value < 1 ? 1 : 0,
		left: `${-45 + shine.value * 160}%`,
	}));
	return (
		<Reveal delay={150} style={styles.cell}>
			<View
				testID="exam-net"
				accessible
				accessibilityLabel={`Net: ${formatNumberTR(net)}`}
				className={cn(CARD, 'bg-accent')}
			>
				<Animated.View
					pointerEvents="none"
					className="absolute inset-y-0 w-1/3 bg-linear-to-r from-white/0 via-white/60 to-white/0"
					style={shineStyle}
				/>
				<View className="mb-1 size-24 items-center justify-center">
					<View style={[StyleSheet.absoluteFill, styles.fromTop]}>
						<Svg width="100%" height="100%" viewBox="0 0 96 96">
							<Circle
								cx={48}
								cy={48}
								r={RING_RADIUS}
								fill="none"
								stroke={BRAND.ink}
								strokeOpacity={0.15}
								strokeWidth={6}
							/>
							{oran > 0 ? (
								<AnimatedCircle
									cx={48}
									cy={48}
									r={RING_RADIUS}
									fill="none"
									stroke={colors.primary}
									strokeWidth={6}
									strokeLinecap="round"
									strokeDasharray={[RING_LENGTH, RING_LENGTH]}
									animatedProps={ring}
								/>
							) : null}
						</Svg>
					</View>
					<CountUp value={net} className="font-display text-2xl tracking-tight text-ink" />
				</View>
				<Text className="text-sm text-ink/70">Net</Text>
			</View>
		</Reveal>
	);
}

/** Colour, pen mark and start time of each count. */
const SAYI_KARTLARI = {
	dogru: {
		label: 'Doğru',
		renk: 'success',
		zemin: 'bg-success/10',
		yazi: 'text-success',
		cizgi: 'M8 21 L17 30 L33 11',
		boy: 38,
		delay: 400,
	},
	yanlis: {
		label: 'Yanlış',
		renk: 'destructive',
		zemin: 'bg-destructive/10',
		yazi: 'text-destructive',
		cizgi: 'M11 11 L30 30 M30 10 L10 31',
		boy: 30,
		delay: 800,
	},
	bos: {
		label: 'Boş',
		renk: 'mutedForeground',
		zemin: 'bg-muted',
		yazi: 'text-muted-foreground',
		cizgi: 'M9 21 C16 18 24 23 32 20',
		boy: 24,
		delay: 1200,
	},
} as const;

/** How many were right, wrong or blank; the card's colour rises as high as their share. */
function SayiKarti({
	tur,
	value,
	total,
}: Readonly<{ tur: keyof typeof SAYI_KARTLARI; value: number; total: number }>) {
	const kart = SAYI_KARTLARI[tur];
	const colors = useThemeColors();
	const level = useEntrance({ delay: kart.delay, duration: 900 });
	const levelStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: level.value }] }));
	return (
		<Reveal delay={150 + kart.delay / 5} style={styles.cell}>
			<View
				accessible
				accessibilityLabel={`${kart.label}: ${value}`}
				className={cn(CARD, kart.zemin)}
			>
				<Animated.View
					pointerEvents="none"
					style={[
						styles.level,
						{
							height: `${total > 0 ? (value / total) * 100 : 0}%`,
							backgroundColor: colors[kart.renk],
						},
						levelStyle,
					]}
				/>
				<Svg width={34} height={34} viewBox="0 0 41 41">
					<PenPath
						d={kart.cizgi}
						length={kart.boy}
						delay={kart.delay}
						duration={450}
						stroke={colors[kart.renk]}
						strokeWidth={5}
					/>
				</Svg>
				<CountUp
					value={value}
					className={cn('mt-1 font-display text-3xl tracking-tight', kart.yazi)}
				/>
				<Text className={cn('text-sm font-medium', kart.yazi)}>{kart.label}</Text>
			</View>
		</Reveal>
	);
}

const styles = StyleSheet.create({
	cell: { flex: 1 },
	/** The ring starts at twelve o'clock. */
	fromTop: { transform: [{ rotate: '-90deg' }] },
	level: {
		position: 'absolute',
		left: 0,
		right: 0,
		bottom: 0,
		opacity: 0.15,
		transformOrigin: 'bottom',
	},
});
