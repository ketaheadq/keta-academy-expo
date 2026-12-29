import { Eraser, Pencil, Trash2, Undo2, X } from 'lucide-react-native';
import {
	type ComponentRef,
	type ReactNode,
	type RefObject,
	useCallback,
	useEffect,
	useRef,
	useState,
} from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, PointerType, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
	type AnimatedRef,
	Easing,
	FadeInDown,
	FadeOutDown,
	type SharedValue,
	scrollTo,
	useAnimatedProps,
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withDelay,
	withSequence,
	withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { G, Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { useUniwind } from 'uniwind';
import { PenPath } from '@/components/shared/pen';
import { selectionFeedback } from '@/lib/haptics';
import { BRAND, useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';

/**
 * One pen line: x1, y1, x2, y2… in thousandths of the card's width, so a drawing keeps its
 * shape when the card gets wider or narrower.
 */
type Cizgi = number[];
type Cizimler = Record<number, Cizgi[]>;
type Arac = 'kalem' | 'silgi';

const GENISLIK = 1000;
const KALINLIK = 2.75;
/** A press that moves less than this is a tap and goes to the option underneath. */
const DOKUNMA_PX = 4;
const SILGI_PX = 14;
/** How far round an option a line must go to count as a circle: hand-drawn ones rarely close. */
const HALKA_DERECE = 270;
/** Ink on the page: blue by day, orange on the dark card (the web pen's colours). */
const MUREKKEP = { light: BRAND.violet, dark: '#f0592b' } as const;

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** The scribbles of each exam being sat. In memory only: they last until the app is closed. */
const hafiza = new Map<string, Cizimler>();

/** Forgets an exam's scribbles: when it starts, and when it has been handed in. */
export function karalamayiSil(slug: string) {
	hafiza.delete(slug);
}

/** The scribbles of one sitting, per question. */
export function useKaralama(slug: string) {
	const [acik, setAcik] = useState(false);
	const [arac, setArac] = useState<Arac>('kalem');
	const [cizimler, setCizimler] = useState<Cizimler>(() => hafiza.get(slug) ?? {});
	/** Earlier states of each question, for "Geri al". */
	const [gecmis, setGecmis] = useState<Record<number, Cizgi[][]>>({});

	const sakla = (next: Cizimler) => {
		hafiza.set(slug, next);
		setCizimler(next);
	};
	const degistir = (soru: number, cizgiler: Cizgi[]) => {
		setGecmis({ ...gecmis, [soru]: [...(gecmis[soru] ?? []), cizimler[soru] ?? []] });
		sakla({ ...cizimler, [soru]: cizgiler });
	};
	const geriAl = (soru: number) => {
		const onceki = gecmis[soru]?.at(-1);
		if (!onceki) return;
		setGecmis({ ...gecmis, [soru]: gecmis[soru].slice(0, -1) });
		sakla({ ...cizimler, [soru]: onceki });
	};

	return { acik, setAcik, arac, setArac, cizimler, gecmis, degistir, geriAl };
}

type Karalama = Readonly<ReturnType<typeof useKaralama>>;

/** Smooth path through the points: each point bends the line, the midpoints lie on it. */
function yol(c: Cizgi) {
	'worklet';
	if (c.length < 2) return '';
	let d = `M${c[0]} ${c[1]}`;
	for (let i = 2; i + 3 < c.length; i += 2)
		d += `Q${c[i]} ${c[i + 1]} ${(c[i] + c[i + 2]) / 2} ${(c[i + 1] + c[i + 3]) / 2}`;
	return `${d}L${c[c.length - 2]} ${c[c.length - 1]}`;
}

/** Distance from a point to the nearest part of the line. */
function uzaklik(c: Cizgi, x: number, y: number) {
	let nearest = Math.hypot(c[0] - x, c[1] - y);
	for (let i = 0; i + 3 < c.length; i += 2) {
		const dx = c[i + 2] - c[i];
		const dy = c[i + 3] - c[i + 1];
		const length = dx * dx + dy * dy;
		const t = length
			? Math.min(1, Math.max(0, ((x - c[i]) * dx + (y - c[i + 1]) * dy) / length))
			: 0;
		nearest = Math.min(nearest, Math.hypot(c[i] + t * dx - x, c[i + 1] + t * dy - y));
	}
	return nearest;
}

/** Degrees the line turns around a point: about 360 for a circle, near 0 when it passes by. */
function donus(c: Cizgi, x: number, y: number) {
	let toplam = 0;
	for (let i = 0; i + 3 < c.length; i += 2) {
		const ax = c[i] - x;
		const ay = c[i + 1] - y;
		const bx = c[i + 2] - x;
		const by = c[i + 3] - y;
		toplam += Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
	}
	return Math.abs(toplam * 180) / Math.PI;
}

export type Kutu = ComponentRef<typeof View>;
/** Where each option's letter and answer are drawn, by letter. */
export type SikKutulari = Map<string, { harf?: Kutu | null; cevap?: Kutu | null }>;

/** The one option the line circles, by its letter or its answer; none when it circles several. */
function halkadakiSik(c: Cizgi, kart: Kutu, siklar: SikKutulari) {
	const box = kart.getBoundingClientRect();
	const scale = GENISLIK / box.width;
	const xs = c.filter((_, i) => i % 2 === 0);
	const genislik = Math.max(...xs) - Math.min(...xs);
	const icinde = (kutu: Kutu | null | undefined) => {
		if (!kutu) return false;
		const r = kutu.getBoundingClientRect();
		// A small ring inside a long answer marks a word, not the answer.
		if (!r.width || genislik < (r.width * scale) / 2) return false;
		const x = (r.x + r.width / 2 - box.x) * scale;
		const y = (r.y + r.height / 2 - box.y) * scale;
		return donus(c, x, y) >= HALKA_DERECE;
	};
	const bulunan = [...siklar].filter(([, sik]) => icinde(sik.harf) || icinde(sik.cevap));
	return bulunan.length === 1 ? bulunan[0][0] : null;
}

/** What two fingers on the card move: the exam's scroll view. */
export type Kaydirma = Readonly<{
	ref: AnimatedRef<Animated.ScrollView>;
	/** How far it is scrolled now, and how far it can be. */
	konum: SharedValue<number>;
	enCok: SharedValue<number>;
}>;

/**
 * The question card with its see-through sheet. One finger or a stylus draws, two fingers
 * scroll the page, and a tap still reaches the option under it, so the student can answer
 * without putting the pen away. Circling an option picks it too: the hand-drawn line fades into
 * the ring every picked option gets, so changing the answer leaves no old circle.
 *
 * The line being drawn lives on the UI thread; it becomes state when the finger lifts.
 */
export function KaralamaKarti({
	karalama,
	soru,
	siklar,
	onHalka,
	kaydirma,
	className,
	children,
}: Readonly<{
	karalama: Karalama;
	soru: number;
	siklar: RefObject<SikKutulari>;
	/** A line went round this option. */
	onHalka: (harf: string) => void;
	kaydirma: Kaydirma;
	className?: string;
	children: ReactNode;
}>) {
	const { acik, arac } = karalama;
	const kayitli = karalama.cizimler[soru] ?? [];
	const { theme } = useUniwind();
	const renk = MUREKKEP[theme === 'dark' ? 'dark' : 'light'];
	const kart = useRef<Kutu>(null);
	const [en, setEn] = useState(0);
	/** What is left while erasing; stored when the finger lifts. */
	const [kalan, setKalan] = useState<Cizgi[] | null>(null);
	/** The circle that just picked an option, fading out. */
	const [sonen, setSonen] = useState<Cizgi | null>(null);
	const olcek = en ? GENISLIK / en : 1;

	const cizgi = useSharedValue<Cizgi>([]);
	const kaydiriyor = useSharedValue(false);
	const parmak = useSharedValue(0);
	const sonY = useSharedValue(0);
	/** Once a stylus is used, fingers only scroll: they may be the resting palm. */
	const kalemVar = useSharedValue(false);

	/** A finished pen line picks the option it circles; any other line stays on the page. */
	const bitir = (yeni: Cizgi) => {
		const harf = kart.current && halkadakiSik(yeni, kart.current, siklar.current);
		if (harf) {
			onHalka(harf);
			setSonen(yeni);
		} else karalama.degistir(soru, [...kayitli, yeni]);
		// Only once the finished line is on screen, or it would blink.
		requestAnimationFrame(() => {
			cizgi.value = [];
		});
	};
	const sil = (x: number, y: number) =>
		setKalan((once) => (once ?? kayitli).filter((c) => uzaklik(c, x, y) > SILGI_PX * olcek));
	const silmeyiBitir = () => {
		if (kalan && kalan.length < kayitli.length) karalama.degistir(soru, kalan);
		setKalan(null);
	};

	const pan = usePanGesture({
		enabled: acik,
		minDistance: DOKUNMA_PX,
		onBegin: (event) => {
			'worklet';
			if (event.pointerType === PointerType.STYLUS) kalemVar.value = true;
			kaydiriyor.value = false;
			// The line starts where the finger went down, not where the press became a line.
			cizgi.value = arac === 'kalem' ? [event.x * olcek, event.y * olcek] : [];
		},
		onUpdate: (event) => {
			'worklet';
			const avuc = kalemVar.value && event.pointerType === PointerType.TOUCH;
			if (!kaydiriyor.value && (event.numberOfPointers > 1 || avuc)) {
				kaydiriyor.value = true;
				parmak.value = 0;
				cizgi.value = [];
			}
			if (kaydiriyor.value) {
				// A finger that lands or lifts moves the middle point; that step is not a scroll.
				if (event.numberOfPointers === parmak.value) {
					const y = kaydirma.konum.value + sonY.value - event.absoluteY;
					scrollTo(kaydirma.ref, 0, Math.min(kaydirma.enCok.value, Math.max(0, y)), false);
				}
				parmak.value = event.numberOfPointers;
				sonY.value = event.absoluteY;
				return;
			}
			const x = Math.round(event.x * olcek * 10) / 10;
			const y = Math.round(event.y * olcek * 10) / 10;
			if (arac === 'silgi') scheduleOnRN(sil, x, y);
			else cizgi.value = [...cizgi.value, x, y];
		},
		onFinalize: (event) => {
			'worklet';
			if (arac === 'silgi') scheduleOnRN(silmeyiBitir);
			else if (!event.canceled && !kaydiriyor.value && cizgi.value.length > 2)
				scheduleOnRN(bitir, cizgi.value);
			else cizgi.value = [];
		},
	});

	const canliProps = useAnimatedProps(() => ({ d: yol(cizgi.value) }));
	const gorunen = kalan ?? kayitli;
	const kalem = {
		stroke: renk,
		strokeWidth: KALINLIK * olcek,
		fill: 'none',
		strokeLinecap: 'round',
		strokeLinejoin: 'round',
	} as const;

	return (
		<GestureDetector gesture={pan}>
			<View
				ref={kart}
				collapsable={false}
				onLayout={(event) => setEn(event.nativeEvent.layout.width)}
				className={className}
			>
				{children}
				{gorunen.length ? (
					<Sayfa olcek={olcek}>
						<Path d={gorunen.map(yol).join(' ')} {...kalem} />
					</Sayfa>
				) : null}
				{sonen ? (
					<SolanCizgi key={sonen.join()}>
						<Sayfa olcek={olcek}>
							<Path d={yol(sonen)} {...kalem} />
						</Sayfa>
					</SolanCizgi>
				) : null}
				{acik ? (
					<Sayfa olcek={olcek}>
						<AnimatedPath animatedProps={canliProps} {...kalem} />
					</Sayfa>
				) : null}
			</View>
		</GestureDetector>
	);
}

/** A see-through sheet as large as the card, measured in thousandths of its width. */
function Sayfa({ olcek, children }: Readonly<{ olcek: number; children: ReactNode }>) {
	return (
		<View pointerEvents="none" style={StyleSheet.absoluteFill}>
			<Svg width="100%" height="100%">
				<G scale={1 / olcek}>{children}</G>
			</Svg>
		</View>
	);
}

function SolanCizgi({ children }: Readonly<{ children: ReactNode }>) {
	const reduceMotion = useReducedMotion();
	const opacity = useSharedValue(reduceMotion ? 0 : 1);
	useEffect(() => {
		opacity.value = withTiming(0, { duration: reduceMotion ? 0 : 450 });
	}, [opacity, reduceMotion]);
	const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
	return (
		<Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
			{children}
		</Animated.View>
	);
}

const KALEM_YERI = 160;

/** Room to work in; it stays while there is a drawing, so the lines keep their place. */
export function KalemYeri({ acik }: Readonly<{ acik: boolean }>) {
	const reduceMotion = useReducedMotion();
	const height = useSharedValue(acik ? KALEM_YERI : 0);
	useEffect(() => {
		height.value = withTiming(acik ? KALEM_YERI : 0, {
			duration: reduceMotion ? 0 : 450,
			easing: Easing.inOut(Easing.cubic),
		});
	}, [acik, height, reduceMotion]);
	const style = useAnimatedStyle(() => ({ height: height.value }));
	return <Animated.View style={style} />;
}

const IPUCU_CIZGISI = 'M1 4 Q6 0 11 4 T21 4 T31 4 T41 4 T51 4 Q58 1 69 3';

/** Opens and closes the pen; sits beside the question number. */
export function KaralamaDugmesi({
	karalama,
	ipucu,
	onIpucuBitti,
}: Readonly<{
	karalama: Karalama;
	/** The pencil underlines its own label once, so a student who just started notices the pen. */
	ipucu: boolean;
	/** Must keep its identity, or the hint starts again. */
	onIpucuBitti: () => void;
}>) {
	const { acik, setAcik } = karalama;
	const colors = useThemeColors();
	const reduceMotion = useReducedMotion();
	const goster = ipucu && !reduceMotion;
	return (
		<Pressable
			testID="exam-pen"
			accessibilityRole="button"
			accessibilityState={{ expanded: acik }}
			onPress={() => {
				onIpucuBitti();
				setAcik(!acik);
			}}
			className={cn(
				'h-10 flex-row items-center gap-2 rounded-full border px-4',
				acik ? 'border-accent bg-accent active:opacity-90' : 'border-input bg-card active:bg-muted',
			)}
		>
			{acik ? <X size={16} color={BRAND.ink} /> : null}
			{!acik && goster ? <GezenKalem onBitti={onIpucuBitti} /> : null}
			{!acik && !goster ? <Pencil size={16} color={colors.foreground} /> : null}
			<View>
				<Text className={cn('text-sm font-semibold', acik ? 'text-ink' : 'text-foreground')}>
					{acik ? 'Kalemi bırak' : 'Üstüne çiz'}
				</Text>
				{!acik && goster ? (
					<View pointerEvents="none" style={styles.ipucuCizgisi}>
						<Svg width="100%" height="100%" viewBox="0 0 70 8" preserveAspectRatio="none">
							<PenPath
								d={IPUCU_CIZGISI}
								length={74}
								delay={900}
								duration={900}
								stroke={BRAND.lime}
								strokeWidth={2.5}
							/>
						</Svg>
					</View>
				) : null}
			</View>
		</Pressable>
	);
}

/** The pencil slides along the label while the line under it is drawn, then hops back. */
function GezenKalem({ onBitti }: Readonly<{ onBitti: () => void }>) {
	const colors = useThemeColors();
	const x = useSharedValue(0);
	const y = useSharedValue(0);
	const turn = useSharedValue(0);

	useEffect(() => {
		const ease = Easing.inOut(Easing.ease);
		x.value = withDelay(
			600,
			withSequence(
				withTiming(24, { duration: 300, easing: ease }),
				withTiming(92, { duration: 900, easing: ease }),
				withTiming(0, { duration: 600, easing: ease }, (finished) => {
					'worklet';
					if (finished) scheduleOnRN(onBitti);
				}),
			),
		);
		y.value = withDelay(
			600,
			withSequence(
				withTiming(5, { duration: 300 }),
				withTiming(5, { duration: 900 }),
				withTiming(-14, { duration: 300, easing: Easing.out(Easing.quad) }),
				withTiming(0, { duration: 300, easing: Easing.in(Easing.quad) }),
			),
		);
		turn.value = withDelay(
			900,
			withSequence(
				...[-9, 7, -9, 7].map((degrees) => withTiming(degrees, { duration: 200 })),
				withTiming(0, { duration: 200 }),
			),
		);
	}, [onBitti, turn, x, y]);

	const style = useAnimatedStyle(() => ({
		zIndex: 1,
		transform: [{ translateX: x.value }, { translateY: y.value }, { rotate: `${turn.value}deg` }],
	}));
	return (
		<Animated.View pointerEvents="none" style={style}>
			<Pencil size={16} color={colors.foreground} />
		</Animated.View>
	);
}

/** Height the open tools take at the bottom of the screen; the page can scroll that much further. */
export const ARACLAR_BOYU = 104;

const aracClass = 'h-11 min-w-11 flex-row items-center justify-center gap-2 rounded-full px-3';

/** Pen, eraser, undo and clear; floats over the bottom of the screen while the pen is out. */
export function KaralamaAraclari({
	karalama,
	soru,
}: Readonly<{ karalama: Karalama; soru: number }>) {
	const { acik, arac, setArac } = karalama;
	const colors = useThemeColors();
	const insets = useSafeAreaInsets();
	const sec = useCallback(
		(yeni: Arac) => {
			selectionFeedback();
			setArac(yeni);
		},
		[setArac],
	);
	if (!acik) return null;

	const secenek = (kendisi: Arac, Icon: typeof Pencil, label: string) => {
		const secili = arac === kendisi;
		return (
			<Pressable
				testID={`exam-pen-${kendisi}`}
				accessibilityRole="button"
				accessibilityState={{ selected: secili }}
				onPress={() => sec(kendisi)}
				className={cn(aracClass, secili ? 'bg-accent' : 'active:bg-muted')}
			>
				<Icon size={16} color={secili ? BRAND.ink : colors.foreground} />
				<Text className={cn('text-sm font-semibold', secili ? 'text-ink' : 'text-foreground')}>
					{label}
				</Text>
			</Pressable>
		);
	};
	const islem = (Icon: typeof Pencil, label: string, etkin: boolean, onPress: () => void) => (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={label}
			accessibilityState={{ disabled: !etkin }}
			disabled={!etkin}
			onPress={onPress}
			className={cn(aracClass, 'active:bg-muted', !etkin && 'opacity-40')}
		>
			<Icon size={16} color={colors.foreground} />
		</Pressable>
	);

	return (
		<Animated.View
			entering={FadeInDown.duration(400)}
			exiting={FadeOutDown.duration(200)}
			pointerEvents="box-none"
			style={[styles.araclar, { bottom: insets.bottom + 12 }]}
		>
			<View pointerEvents="none" className="rounded-full border border-border bg-card px-3 py-1">
				<Text className="text-xs text-muted-foreground">
					İki parmakla kaydır, şıkkı daire içine al.
				</Text>
			</View>
			<View
				accessibilityRole="toolbar"
				accessibilityLabel="Çizim araçları"
				className="flex-row items-center gap-1 rounded-full border border-border bg-card p-1"
				style={styles.golge}
			>
				{secenek('kalem', Pencil, 'Kalem')}
				{secenek('silgi', Eraser, 'Silgi')}
				{islem(Undo2, 'Geri al', Boolean(karalama.gecmis[soru]?.length), () =>
					karalama.geriAl(soru),
				)}
				{islem(Trash2, 'Hepsini sil', Boolean(karalama.cizimler[soru]?.length), () =>
					karalama.degistir(soru, []),
				)}
			</View>
		</Animated.View>
	);
}

const styles = StyleSheet.create({
	ipucuCizgisi: { position: 'absolute', left: 0, right: 0, bottom: -5, height: 8 },
	araclar: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: 6 },
	golge: { boxShadow: '0 1px 2px rgba(15,23,42,0.08), 0 10px 28px -10px rgba(15,23,42,0.4)' },
});
