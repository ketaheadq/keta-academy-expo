import { useRouter } from 'expo-router';
import {
	ArrowRight,
	Check,
	ChevronLeft,
	ChevronRight,
	FileText,
	GraduationCap,
	Play,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
	FlatList,
	type NativeScrollEvent,
	type NativeSyntheticEvent,
	Pressable,
	ScrollView,
	Text,
	useWindowDimensions,
	View,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { DenemeCard } from '@/components/features/deneme/deneme-card';
import { CourseCard } from '@/components/shared/course-card';
import { Console, SignalDot } from '@/components/shared/fx';
import { AnimatedProgress, Reveal } from '@/components/shared/motion';
import { SectionHeading } from '@/components/shared/states';
import { Image } from '@/components/ui/image';
import { type DenemeSummary, getDenemeler } from '@/lib/deneme';
import { DEFAULT_SLIDES, getHomeSlides, type Slide } from '@/lib/home';
import { openExternalUrl, toAppRoute } from '@/lib/routes';
import {
	getCourseProgress,
	getPublishedCourses,
	getSubjects,
	type StrapiCourse,
	type StrapiSubject,
} from '@/lib/strapi';
import { BRAND, useThemeColors } from '@/lib/theme';
import { useJWT } from '@/stores/auth-store';

const SLIDER_INTERVAL = 6000;
const SLIDER_INSET = 20;

const GLOW_LIME = { boxShadow: '0 10px 30px rgba(201,246,111,0.45)' } as const;

const HERO_STATS = [
	{ k: 'Deneme', v: 'Anında net' },
	{ k: 'Analiz', v: 'Konu konu' },
	{ k: 'Ders', v: 'Kendi hızında' },
];

const FOCUS_STEPS = [
	{ label: 'Konuyu izle', done: true },
	{ label: 'Kendini dene', done: false },
	{ label: 'Eksikleri analiz et', done: false },
];

/** Shown on slides without an image: a glass "today's focus" card. */
function FocusCard() {
	return (
		<View className="rounded-2xl border border-bone/10 bg-bone/5 p-4">
			<View className="flex-row items-center justify-between border-bone/10 border-b pb-3">
				<View>
					<Text className="font-mono text-[8px] text-lime uppercase tracking-[1.8px]">
						Bugünün odağı
					</Text>
					<Text className="mt-1 font-display text-bone text-sm tracking-tight">Fonksiyonlar</Text>
					<Text className="text-bone/50 text-xs">Matematik · 12 dk</Text>
				</View>
				<View className="size-10 items-center justify-center rounded-2xl bg-lime" style={GLOW_LIME}>
					<Play size={16} color={BRAND.ink} fill={BRAND.ink} />
				</View>
			</View>
			{FOCUS_STEPS.map((step, i) => (
				<View key={step.label} className="mt-2.5 flex-row items-center gap-2.5">
					<View
						className={
							step.done
								? 'size-5 items-center justify-center rounded-full bg-lime'
								: 'size-5 items-center justify-center rounded-full border border-bone/20'
						}
					>
						{step.done ? (
							<Check size={11} color={BRAND.ink} />
						) : (
							<Text className="font-mono text-[9px] text-bone/50">{i + 1}</Text>
						)}
					</View>
					<Text
						className={step.done ? 'text-bone/45 text-xs line-through' : 'text-bone/85 text-xs'}
					>
						{step.label}
					</Text>
				</View>
			))}
			<View className="mt-3 h-1.5 overflow-hidden rounded-full bg-bone/10">
				<View className="h-full w-1/3 rounded-full bg-linear-to-r from-lilac to-lime" />
			</View>
		</View>
	);
}

const SAMPLE_TOPICS = [
	{ label: 'Üslü İfadeler', value: 83 },
	{ label: 'Çarpanlar ve Katlar', value: 60 },
	{ label: 'Kareköklü İfadeler', value: 25 },
];

function HomeSlider({ slides }: { slides: Slide[] }) {
	const router = useRouter();
	const colors = useThemeColors();
	const reduceMotion = useReducedMotion();
	const { width: windowWidth } = useWindowDimensions();
	// Each page is exactly as wide as the list, with the card inset by padding. Paging on
	// native and scroll-snap on web both move by the list width, so offsets line up with
	// slides (a card + gap narrower than the viewport used to drift off on every swipe).
	const [measuredWidth, setMeasuredWidth] = useState(0);
	const pageWidth = measuredWidth || windowWidth;
	const listRef = useRef<FlatList<Slide>>(null);
	const [index, setIndex] = useState(0);
	const [autoplayPaused, setAutoplayPaused] = useState(false);

	const scrollToSlide = useCallback(
		(next: number) => {
			listRef.current?.scrollToOffset({ offset: next * pageWidth, animated: !reduceMotion });
			setIndex(next);
		},
		[pageWidth, reduceMotion],
	);

	useEffect(() => {
		if (slides.length < 2 || autoplayPaused || reduceMotion) return;
		const timer = setInterval(() => {
			setIndex((current) => {
				const next = (current + 1) % slides.length;
				listRef.current?.scrollToOffset({ offset: next * pageWidth, animated: true });
				return next;
			});
		}, SLIDER_INTERVAL);
		return () => clearInterval(timer);
	}, [slides.length, pageWidth, autoplayPaused, reduceMotion]);

	const onScroll = useCallback(
		(event: NativeSyntheticEvent<NativeScrollEvent>) => {
			if (!pageWidth) return;
			const next = Math.round(event.nativeEvent.contentOffset.x / pageWidth);
			if (next >= 0 && next < slides.length) setIndex(next);
		},
		[pageWidth, slides.length],
	);

	const getItemLayout = useCallback(
		(_: ArrayLike<Slide> | null | undefined, itemIndex: number) => ({
			length: pageWidth,
			offset: pageWidth * itemIndex,
			index: itemIndex,
		}),
		[pageWidth],
	);

	const openSlide = (slide: Slide) => {
		if (!slide.butonYazisi || !slide.link) return;
		const route = toAppRoute(slide.link);
		if (!route) return;
		if (/^https?:\/\//.test(route)) openExternalUrl(route);
		else router.push(route as never);
	};

	return (
		<View className="mb-8">
			<FlatList
				ref={listRef}
				data={slides}
				keyExtractor={(slide) => String(slide.id)}
				horizontal
				pagingEnabled
				onLayout={(event) => setMeasuredWidth(event.nativeEvent.layout.width)}
				getItemLayout={getItemLayout}
				showsHorizontalScrollIndicator={false}
				onScroll={onScroll}
				onScrollBeginDrag={() => setAutoplayPaused(true)}
				onScrollEndDrag={() => setAutoplayPaused(false)}
				onMomentumScrollEnd={() => setAutoplayPaused(false)}
				scrollEventThrottle={16}
				renderItem={({ item }) => (
					<View style={{ width: pageWidth, paddingHorizontal: SLIDER_INSET }}>
						<Console contentClassName="gap-4 p-6">
							<View className="flex-row items-center justify-between">
								<View className="flex-row items-center gap-2 rounded-full border border-bone/10 bg-bone/5 px-3 py-1.5">
									<SignalDot size={6} />
									<Text className="font-mono text-[9px] text-lime uppercase tracking-[2px]">
										Yeni nesil öğrenme · 2027
									</Text>
								</View>
								<Text className="font-mono text-[10px] text-bone/45 tracking-[2px]">
									{String(slides.indexOf(item) + 1).padStart(2, '0')} —{' '}
									{String(slides.length).padStart(2, '0')}
								</Text>
							</View>
							{item.gorselUrl ? (
								<View className="overflow-hidden rounded-2xl border border-bone/10">
									<Image
										source={{ uri: item.gorselUrl }}
										accessibilityLabel={item.baslik}
										style={{ width: '100%', height: 180 }}
									/>
									<View className="absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-ink/80 to-transparent" />
								</View>
							) : (
								<FocusCard />
							)}
							<Text className="font-display text-[26px] text-bone leading-[30px] tracking-tight">
								{item.baslik}
							</Text>
							{item.altMetin ? (
								<Text className="text-bone/60 text-sm leading-relaxed">{item.altMetin}</Text>
							) : null}
							{item.butonYazisi && item.link ? (
								<Pressable
									onPress={() => openSlide(item)}
									className="mt-1 flex-row items-center self-start rounded-full bg-lime px-6 py-3 active:opacity-90"
									style={GLOW_LIME}
								>
									<Text className="font-bold text-ink text-sm">{item.butonYazisi}</Text>
									<ArrowRight size={16} color={BRAND.ink} style={{ marginLeft: 8 }} />
								</Pressable>
							) : null}
							<View className="mt-1 flex-row border-bone/10 border-t pt-4">
								{HERO_STATS.map((stat) => (
									<View key={stat.k} className="flex-1">
										<Text className="font-mono text-[8px] text-bone/40 uppercase tracking-[1.8px]">
											{stat.k}
										</Text>
										<Text className="mt-1 font-semibold text-bone/85 text-xs">{stat.v}</Text>
									</View>
								))}
							</View>
						</Console>
					</View>
				)}
			/>
			{slides.length > 1 ? (
				<View className="mt-4 flex-row items-center justify-center gap-2">
					<Pressable
						accessibilityLabel="Önceki slayt"
						onPress={() => scrollToSlide((index - 1 + slides.length) % slides.length)}
						className="rounded-full border border-border bg-card p-2 active:bg-muted"
					>
						<ChevronLeft size={16} color={colors.mutedForeground} />
					</Pressable>
					{slides.map((slide, dotIndex) => (
						<View
							key={`dot-${slide.id}`}
							className={
								dotIndex === index
									? 'h-1.5 w-8 rounded-full bg-linear-to-r from-violet to-lime'
									: 'h-1.5 w-1.5 rounded-full bg-muted-foreground/40'
							}
						/>
					))}
					<Pressable
						accessibilityLabel="Sonraki slayt"
						onPress={() => scrollToSlide((index + 1) % slides.length)}
						className="rounded-full border border-border bg-card p-2 active:bg-muted"
					>
						<ChevronRight size={16} color={colors.mutedForeground} />
					</Pressable>
				</View>
			) : null}
		</View>
	);
}

export default function HomeScreen() {
	const router = useRouter();
	const jwt = useJWT();
	const [slides, setSlides] = useState<Slide[]>(DEFAULT_SLIDES);
	const [denemeler, setDenemeler] = useState<DenemeSummary[]>([]);
	const [courses, setCourses] = useState<StrapiCourse[]>([]);
	const [subjects, setSubjects] = useState<StrapiSubject[]>([]);
	const [coursesFailed, setCoursesFailed] = useState(false);
	const [progress, setProgress] = useState<Record<string, number>>({});

	useEffect(() => {
		let active = true;
		void getHomeSlides().then((result) => {
			if (active) setSlides(result);
		});
		void getDenemeler()
			.then((result) => {
				if (active) setDenemeler(result);
			})
			.catch(() => {});
		getSubjects()
			.then((result) => {
				if (active) setSubjects(result);
			})
			.catch(() => {});
		getPublishedCourses(3)
			.then((result) => {
				if (!active) return;
				setCourses(result);
				setCoursesFailed(false);
			})
			.catch(() => {
				if (active) setCoursesFailed(true);
			});
		return () => {
			active = false;
		};
	}, []);

	useEffect(() => {
		let active = true;
		setProgress({});
		if (!jwt || !courses.length) return;
		void Promise.all(
			courses.map(async (course) => {
				try {
					const result = await getCourseProgress(course.documentId, jwt);
					const percent =
						result.status === 'completed'
							? 100
							: result.totalLessons
								? Math.min(99, Math.round((result.completedLessons / result.totalLessons) * 100))
								: 0;
					return [course.documentId, percent] as const;
				} catch {
					return null;
				}
			}),
		).then((entries) => {
			if (!active) return;
			setProgress(Object.fromEntries(entries.filter(Boolean) as [string, number][]));
		});
		return () => {
			active = false;
		};
	}, [jwt, courses]);

	const exams = useMemo(() => denemeler.slice(0, 4), [denemeler]);

	return (
		<ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 40 }}>
			<View className="pt-6 pb-10">
				<Reveal>
					<HomeSlider slides={slides} />
				</Reveal>

				{exams.length ? (
					<View className="mb-8 px-5">
						<SectionHeading
							eyebrow="01 · Deneme laboratuvarı"
							title="Bu dönemin denemeleri"
							actionLabel="Tümünü gör"
							onAction={() => router.push('/deneme-sinavlari')}
						/>
						<Text className="-mt-2 mb-4 text-muted-foreground text-sm">
							Kayıt olmadan çöz, netini hemen gör.
						</Text>
						<View className="gap-3">
							{exams.map((deneme) => (
								<DenemeCard
									key={deneme.documentId}
									deneme={deneme}
									onPress={() => router.push(`/deneme-sinavlari/${deneme.slug}`)}
								/>
							))}
						</View>
					</View>
				) : null}

				<View className="mb-8 px-5">
					<SectionHeading
						eyebrow="02 · Ders arşivi"
						title="Dersler"
						actionLabel="Tüm dersler"
						onAction={() => router.push('/courses')}
					/>
					{coursesFailed ? (
						<Text className="text-destructive text-sm">
							Dersler şu anda yüklenemiyor. Lütfen biraz sonra tekrar dene.
						</Text>
					) : courses.length ? (
						<View className="gap-3">
							{courses.map((course) => (
								<CourseCard
									key={course.documentId}
									course={course}
									hasJwt={!!jwt}
									progress={progress[course.documentId] ?? null}
									onPress={() => router.push(`/courses/${course.slug}`)}
								/>
							))}
						</View>
					) : (
						<Text className="text-muted-foreground text-sm">Henüz yayımlanmış ders yok.</Text>
					)}
				</View>

				{subjects.length ? (
					<View className="mb-8 px-5">
						<SectionHeading eyebrow="03 · Keşfet" title="Konular" />
						<View className="flex-row flex-wrap gap-2">
							{subjects.map((subject) => (
								<Pressable
									key={subject.documentId}
									onPress={() => router.push(`/konular/${subject.slug}`)}
									className="rounded-full border border-input bg-card px-4 py-2 active:bg-muted"
								>
									<Text className="font-medium text-foreground text-sm">{subject.title}</Text>
								</Pressable>
							))}
						</View>
					</View>
				) : null}

				<View className="mb-8 px-5">
					<View className="gap-4 rounded-3xl border border-border bg-card p-6">
						<View className="flex-row items-center gap-3">
							<View className="size-11 items-center justify-center rounded-2xl bg-ink">
								<GraduationCap size={22} color={BRAND.lime} />
							</View>
							<Text className="font-display text-base text-foreground tracking-tight">
								Çağlar Hoca kimdir?
							</Text>
						</View>
						<Text className="text-muted-foreground leading-relaxed">
							ODTÜ Fizik mezunu Çağlar Hoca, ortaokul ve lise öğrencilerine LGS, TYT, AYT ve okul
							sınavları için matematik dersi veriyor. Konuları ezberletmeden, "neden" ve "nasıl"
							sorularıyla anlatıyor; her öğrenciyle seviyesine ve hedefine göre ilerliyor.
						</Text>
						<Pressable
							onPress={() => router.push('/ozel-ders')}
							className="self-start rounded-full bg-primary px-5 py-2.5 active:opacity-90"
						>
							<Text className="font-bold text-primary-foreground text-sm">Özel ders bilgisi</Text>
						</Pressable>
					</View>
				</View>

				<View className="px-5">
					<Reveal delay={120}>
						<Console contentClassName="gap-5 p-6">
							<View className="flex-row items-center gap-2 self-start rounded-full border border-bone/10 bg-bone/5 px-3 py-1.5">
								<SignalDot size={6} />
								<Text className="font-mono text-[9px] text-lime uppercase tracking-[2px]">
									Veli modu · Sonuçlar, tahmin değil
								</Text>
							</View>
							<Text className="font-display text-[22px] text-bone leading-[27px] tracking-tight">
								Çocuğunuz nerede eksik, birlikte görün.
							</Text>
							<Text className="text-bone/65 text-sm leading-relaxed">
								Ücretsiz denemeyi çözen öğrencinin PDF analiz raporu hemen hazırlanır: yanlış
								yaptığı her soru çözümüyle, konu konu başarısı, izlemesi gereken dersler ve Çağlar
								Hoca'nın notu. İsterseniz raporu 15 dakikada birlikte değerlendiririz.
							</Text>

							<View className="gap-4 rounded-2xl border border-bone/10 bg-bone/5 p-4">
								<Text className="font-mono text-[9px] text-bone/45 uppercase tracking-[1.8px]">
									Örnek rapor · konu analizi
								</Text>
								{SAMPLE_TOPICS.map((topic, i) => (
									<View key={topic.label} className="gap-1.5">
										<View className="flex-row justify-between">
											<Text className="font-medium text-bone/80 text-xs">{topic.label}</Text>
											<Text className="font-mono text-bone/60 text-xs">%{topic.value}</Text>
										</View>
										<AnimatedProgress
											progress={topic.value}
											className="h-1.5"
											trackClassName="bg-bone/10"
											color={[BRAND.lime, BRAND.lilac, BRAND.coral][i] ?? BRAND.lime}
											accessibilityLabel="Konu ilerlemesi"
										/>
									</View>
								))}
							</View>

							<View className="rounded-2xl border border-bone/10 bg-bone/5 p-4">
								<Text className="mb-1 font-mono text-[8px] text-lime uppercase tracking-[1.8px]">
									Öğretmen notu
								</Text>
								<Text className="text-bone/75 text-sm italic leading-relaxed">
									Öncelikle kareköklü ifadelere çalışalım: şu dersi izle → Kareköklü İfadelerde
									Sadeleştirme
								</Text>
							</View>

							<View className="gap-3">
								<Pressable
									onPress={() => router.push('/deneme-sinavlari')}
									className="flex-row items-center justify-center rounded-full bg-lime py-3.5 active:opacity-90"
									style={GLOW_LIME}
								>
									<Text className="font-bold text-ink text-sm">Ücretsiz deneme çöz</Text>
								</Pressable>
								<Pressable
									onPress={() => router.push('/ozel-ders')}
									className="flex-row items-center justify-center rounded-full border border-bone/15 bg-bone/5 py-3.5 active:bg-bone/10"
								>
									<Text className="font-bold text-bone text-sm">Deneme dersi için yazın</Text>
								</Pressable>
								<Pressable
									onPress={() => openExternalUrl('https://ketalearn.cloud/ornek-deneme-raporu.pdf')}
									className="flex-row items-center justify-center gap-2 py-1 active:opacity-70"
								>
									<FileText size={15} color={BRAND.lime} />
									<Text className="font-semibold text-lime text-sm">
										Örnek PDF raporu inceleyin
									</Text>
								</Pressable>
							</View>
						</Console>
					</Reveal>
				</View>
			</View>
		</ScrollView>
	);
}
