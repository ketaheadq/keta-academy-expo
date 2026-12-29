import { useRouter } from 'expo-router';
import { useScrollToTop } from 'expo-router/react-navigation';
import {
	ArrowRight,
	BarChart3,
	ClipboardCheck,
	type LucideIcon,
	Play,
	RotateCw,
	Sparkles,
} from 'lucide-react-native';
import {
	type ComponentRef,
	createElement,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import {
	FlatList,
	Pressable,
	RefreshControl,
	ScrollView,
	Text,
	useWindowDimensions,
	View,
} from 'react-native';
import { DenemeCard } from '@/components/features/deneme/deneme-card';
import { SavedReportsSection } from '@/components/features/deneme/saved-reports';
import {
	ExamSteps,
	HomeGuides,
	HomeParents,
	HomeYazililar,
} from '@/components/features/home/home-sections';
import { ForYourGrade } from '@/components/features/onboarding/grade-shortcuts';
import { CourseCard } from '@/components/shared/course-card';
import { Doodles } from '@/components/shared/doodles';
import { FlyingText } from '@/components/shared/flying-text';
import { SHADOW_FLOAT } from '@/components/shared/fx';
import { Reveal } from '@/components/shared/motion';
import { SearchField } from '@/components/shared/search-field';
import { CardSkeletonList } from '@/components/shared/skeleton';
import { SectionHeading } from '@/components/shared/states';
import { Image } from '@/components/ui/image';
import { useCourseProgress } from '@/hooks/use-course-progress';
import { type ApiCourse, type ApiSubject, getPublishedCourses, getSubjects } from '@/lib/api';
import { type DenemeSummary, getDenemeler } from '@/lib/deneme';
import { DEFAULT_SLIDES, getHomeSlides, type Slide } from '@/lib/home';
import { GRADES } from '@/lib/onboarding';
import { invalidateRequestCache } from '@/lib/request-cache';
import { openExternalUrl, toAppRoute } from '@/lib/routes';
import { subjectColor } from '@/lib/subject-style';
import { BRAND, useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { useJWT } from '@/stores/auth-store';

const CARD_GAP = 14;
const SIDE_INSET = 20;

/** Card colors, in turn: light, blue, ink (the web hero's tones). */
const TONES = [
	{
		card: 'border border-border bg-card',
		icon: 'bg-secondary',
		title: 'text-card-foreground',
		text: 'text-muted-foreground',
		link: 'text-primary',
	},
	{
		card: 'border border-primary bg-primary',
		icon: 'bg-primary-foreground/15',
		title: 'text-primary-foreground',
		text: 'text-primary-foreground/90',
		link: 'text-primary-foreground',
	},
	{
		card: 'border border-bone/10 bg-ink',
		icon: 'bg-accent',
		title: 'text-[#e2e8f0]',
		text: 'text-[#e2e8f0]/80',
		link: 'text-[#e2e8f0]',
	},
] as const;

/** Slides have no icon field, so the icon follows where the slide leads. */
function iconFor(link: string | null | undefined): LucideIcon {
	if (!link) return Sparkles;
	if (/rapor|analiz|veli/i.test(link)) return BarChart3;
	if (/deneme|sinav/i.test(link)) return ClipboardCheck;
	if (/kurs|ders|konu/i.test(link)) return Play;
	return Sparkles;
}

function SlideCard({
	slide,
	index,
	width,
	onOpen,
}: Readonly<{
	slide: Slide;
	index: number;
	width: number;
	onOpen: (slide: Slide) => void;
}>) {
	const colors = useThemeColors();
	const toneIndex = index % TONES.length;
	const tone = TONES[toneIndex];
	const iconColor = [colors.primary, colors.primaryForeground, BRAND.ink][toneIndex];
	const linkColor = [colors.primary, colors.primaryForeground, '#e2e8f0'][toneIndex];

	return (
		<Pressable
			disabled={!slide.link}
			onPress={() => onOpen(slide)}
			accessibilityRole={slide.link ? 'link' : undefined}
			accessibilityLabel={slide.baslik}
			className={cn('overflow-hidden rounded-[22px] p-6 active:opacity-90', tone.card)}
			style={[{ width }, SHADOW_FLOAT]}
		>
			{slide.gorselUrl ? (
				<View className="-mx-6 -mt-6 mb-5" style={{ aspectRatio: 16 / 9 }}>
					<Image
						source={{ uri: slide.gorselUrl }}
						accessibilityLabel=""
						style={{ width: '100%', height: '100%' }}
					/>
				</View>
			) : (
				<View className={cn('mb-5 size-13 items-center justify-center rounded-2xl', tone.icon)}>
					{createElement(iconFor(slide.link), { size: 24, color: iconColor })}
				</View>
			)}
			<Text
				className={cn('font-display-bold text-[22px] leading-[27px] tracking-tight', tone.title)}
			>
				{slide.baslik}
			</Text>
			{slide.altMetin ? (
				<Text className={cn('mt-2 text-base leading-relaxed', tone.text)}>{slide.altMetin}</Text>
			) : null}
			{slide.link ? (
				<View className="mt-5 flex-row items-center gap-2">
					<Text className={cn('text-[15px] font-semibold', tone.link)}>
						{slide.butonYazisi || 'İncele'}
					</Text>
					<ArrowRight size={16} color={linkColor} />
				</View>
			) : null}
		</Pressable>
	);
}

/**
 * Home hero: one question with a search box, then the slides from the admin panel
 * ("Anasayfa Slaytı") as a row of cards that scrolls sideways.
 */
function HomeHero({ slides }: Readonly<{ slides: Slide[] }>) {
	const router = useRouter();
	const colors = useThemeColors();
	const { width: windowWidth } = useWindowDimensions();
	const [query, setQuery] = useState('');
	const cardWidth = Math.min(Math.round(windowWidth * 0.82), 360);

	const openSlide = (slide: Slide) => {
		const route = toAppRoute(slide.link);
		if (!route) return;
		if (/^https?:\/\//.test(route)) openExternalUrl(route);
		else router.push(route as never);
	};

	const search = () => {
		const q = query.trim();
		router.push(q ? { pathname: '/courses', params: { q } } : '/courses');
	};

	return (
		<View className="mb-10">
			<View className="items-center px-5">
				<Doodles />
				<FlyingText
					text="Sadece net değil, eksik konular da"
					underline="eksik"
					className="font-display-bold text-[32px] leading-[36px] tracking-tight text-foreground"
				/>
				<Text className="mt-3 text-center text-base leading-relaxed text-muted-foreground">
					Kayıt olmadan ücretsiz deneme çöz, netin ve konu raporun hemen çıksın. Raporu bir öğretmen
					ailenle ücretsiz değerlendirsin.
				</Text>
				<Pressable
					testID="home-exam"
					onPress={() => router.push('/deneme-sinavlari')}
					accessibilityRole="link"
					className="mt-5 h-13 flex-row items-center gap-2.5 rounded-2xl bg-primary px-6 active:bg-primary/90"
				>
					<Text className="text-base font-semibold text-primary-foreground">
						Ücretsiz deneme çöz
					</Text>
					<ArrowRight size={18} color={colors.primaryForeground} />
				</Pressable>
				<Text className="mt-8 text-center font-semibold text-foreground">
					Ücretsiz 5–12. sınıf dersleri ve deneme sınavları
				</Text>
				<SearchField
					size="lg"
					testID="home-search"
					value={query}
					onChangeText={setQuery}
					onSubmit={search}
					placeholder="Bir konu ara: üslü ifadeler, fotosentez…"
					accessibilityLabel="Ders veya konu ara"
					className="mt-3 w-full"
				/>
			</View>

			<Text className="mt-5 px-5 text-sm font-medium text-muted-foreground">Sınıfına git:</Text>
			<ScrollView
				horizontal
				showsHorizontalScrollIndicator={false}
				accessibilityLabel="Sınıfına göre dersler"
				className="mt-2.5"
				contentContainerStyle={{ paddingHorizontal: SIDE_INSET, gap: 8 }}
			>
				{GRADES.map((grade) => (
					<Pressable
						key={grade}
						testID={`home-grade-${grade}`}
						onPress={() =>
							router.push({ pathname: '/courses', params: { sinif: grade, istek: Date.now() } })
						}
						accessibilityRole="link"
						className="h-11 justify-center rounded-full border border-border bg-card px-4 active:bg-muted"
					>
						<Text className="text-sm font-semibold text-foreground">{grade}. sınıf</Text>
					</Pressable>
				))}
			</ScrollView>

			<FlatList
				data={slides}
				keyExtractor={(slide) => String(slide.id)}
				horizontal
				showsHorizontalScrollIndicator={false}
				snapToInterval={cardWidth + CARD_GAP}
				decelerationRate="fast"
				accessibilityLabel="Öne çıkanlar"
				className="mt-8"
				contentContainerStyle={{ paddingHorizontal: SIDE_INSET, gap: CARD_GAP, paddingBottom: 12 }}
				renderItem={({ item, index }) => (
					<SlideCard slide={item} index={index} width={cardWidth} onOpen={openSlide} />
				)}
			/>
		</View>
	);
}

export default function HomeScreen() {
	const router = useRouter();
	const colors = useThemeColors();
	const jwt = useJWT();
	const [slides, setSlides] = useState<Slide[]>(DEFAULT_SLIDES);
	const [denemeler, setDenemeler] = useState<DenemeSummary[]>([]);
	const [courses, setCourses] = useState<ApiCourse[]>([]);
	const [subjects, setSubjects] = useState<ApiSubject[]>([]);
	const [coursesFailed, setCoursesFailed] = useState(false);
	const progress = useCourseProgress(courses, jwt);
	const [loaded, setLoaded] = useState(false);
	const [refreshing, setRefreshing] = useState(false);
	const mounted = useRef(true);
	const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
	// Tapping the active tab again scrolls back to the top.
	useScrollToTop(scrollRef);

	/** Fetches every section; each state update happens once its answer is in. */
	const load = useCallback(async () => {
		await Promise.all([
			getHomeSlides().then((result) => {
				if (mounted.current) setSlides(result);
			}),
			getDenemeler()
				.then((result) => {
					if (mounted.current) setDenemeler(result);
				})
				.catch(() => {}),
			getSubjects()
				.then((result) => {
					if (mounted.current) setSubjects(result);
				})
				.catch(() => {}),
			getPublishedCourses(3)
				.then((result) => {
					if (!mounted.current) return;
					setCourses(result);
					setCoursesFailed(false);
				})
				.catch(() => {
					if (mounted.current) setCoursesFailed(true);
				}),
		]);
		if (mounted.current) setLoaded(true);
	}, []);

	useEffect(() => {
		mounted.current = true;
		void load();
		return () => {
			mounted.current = false;
		};
	}, [load]);

	/** Pull to refresh: drop the cached answers so the lists really reload. */
	const refresh = useCallback(async () => {
		setRefreshing(true);
		invalidateRequestCache();
		await load();
		if (mounted.current) setRefreshing(false);
	}, [load]);

	// The LGS exam comes first: most students arrive for it.
	const exams = useMemo(() => {
		const lgs = denemeler.filter((deneme) => deneme.sinavTuru === 'LGS');
		const others = denemeler.filter((deneme) => deneme.sinavTuru !== 'LGS');
		return [...lgs, ...others].slice(0, 3);
	}, [denemeler]);

	return (
		<ScrollView
			ref={scrollRef}
			testID="home-scroll"
			className="flex-1"
			contentContainerStyle={{ paddingBottom: 40 }}
			keyboardShouldPersistTaps="handled"
			keyboardDismissMode="on-drag"
			refreshControl={
				<RefreshControl
					refreshing={refreshing}
					onRefresh={refresh}
					tintColor={colors.primary}
					colors={[colors.primary]}
					progressBackgroundColor={colors.card}
				/>
			}
		>
			<View className="pt-6 pb-10">
				<Reveal>
					<HomeHero slides={slides} />
				</Reveal>

				<ForYourGrade />
				<SavedReportsSection />

				{exams.length || !loaded ? (
					<View className="mb-8 px-5">
						<SectionHeading
							eyebrow="Deneme sınavları"
							title="Hazır olduğunda, sınava gir."
							description="LGS ve okul sınavlarına göre hazırlanmış denemeler. Hepsi ücretsiz."
							actionLabel="Tüm denemeler"
							onAction={() => router.push('/deneme-sinavlari')}
						/>
						<ExamSteps />
						{exams.length ? (
							<View className="gap-3">
								{exams.map((deneme, index) => (
									<DenemeCard
										key={deneme.documentId}
										deneme={deneme}
										index={index}
										onPress={() => router.push(`/deneme-sinavlari/${deneme.slug}`)}
									/>
								))}
							</View>
						) : (
							<CardSkeletonList count={2} label="Denemeler yükleniyor" />
						)}
					</View>
				) : null}

				<HomeYazililar />

				<View className="mb-8 px-5">
					<SectionHeading
						eyebrow="Dersler"
						title="Merak ettiğin yere başla."
						description="Konu anlatımlarını izle, quizlerle pekiştir ve kendi öğrenme ritmini oluştur."
						actionLabel="Tüm dersler"
						onAction={() => router.push('/courses')}
					/>
					<HomeCourses
						courses={courses}
						loading={!loaded}
						failed={coursesFailed}
						progress={progress}
						hasJwt={!!jwt}
						onRetry={() => {
							setCoursesFailed(false);
							setLoaded(false);
							void load();
						}}
					/>
				</View>

				{subjects.length ? (
					<View className="mb-8 px-5">
						<SectionHeading
							eyebrow="Keşfet"
							title="Konular"
							description="Bir konu seç, o konudaki tüm dersleri gör."
						/>
						<View className="flex-row flex-wrap gap-2">
							{subjects.map((subject) => (
								<Pressable
									key={subject.documentId}
									onPress={() => router.push(`/konular/${subject.slug}`)}
									accessibilityRole="link"
									accessibilityLabel={`${subject.title} dersleri`}
									className="flex-row items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 active:bg-muted"
								>
									<View
										className="size-2.5 rounded-full"
										style={{ backgroundColor: subjectColor(subject) }}
									/>
									<Text className="text-sm font-semibold text-foreground">{subject.title}</Text>
								</Pressable>
							))}
						</View>
					</View>
				) : null}

				<HomeGuides />
				<HomeParents />

				<View className="mt-8 px-5">
					<View className="gap-5 rounded-3xl bg-primary p-7">
						<View className="gap-2">
							<Text className="font-display-bold text-[24px] leading-[29px] tracking-tight text-primary-foreground">
								Bugün bir deneme çöz, eksiğini gör.
							</Text>
							<Text className="text-base leading-relaxed text-primary-foreground/90">
								Ücretsiz, kayıt gerekmez. Bitirince netin ve konu raporun hemen hazır.
							</Text>
						</View>
						<Pressable
							onPress={() => router.push('/deneme-sinavlari')}
							accessibilityRole="button"
							className="h-14 flex-row items-center gap-2.5 self-start rounded-2xl bg-accent px-6 active:opacity-90"
						>
							<Text className="text-base font-semibold text-accent-foreground">Denemeye başla</Text>
							<ArrowRight size={18} color={BRAND.ink} />
						</Pressable>
					</View>
				</View>
			</View>
		</ScrollView>
	);
}

function HomeCourses({
	courses,
	loading,
	failed,
	progress,
	hasJwt,
	onRetry,
}: Readonly<{
	courses: ApiCourse[];
	loading: boolean;
	failed: boolean;
	progress: Record<string, number>;
	hasJwt: boolean;
	onRetry: () => void;
}>) {
	const router = useRouter();
	const colors = useThemeColors();
	if (failed) {
		return (
			<View className="items-start gap-3 rounded-2xl border border-border bg-card p-5">
				<Text className="text-sm leading-relaxed text-muted-foreground">
					Dersler şu anda yüklenemiyor. Bağlantını kontrol edip tekrar dene.
				</Text>
				<Pressable
					onPress={onRetry}
					accessibilityRole="button"
					className="flex-row items-center gap-2 rounded-full bg-primary px-4 py-2.5 active:bg-primary/90"
				>
					<RotateCw size={14} color={colors.primaryForeground} />
					<Text className="text-sm font-semibold text-primary-foreground">Tekrar dene</Text>
				</Pressable>
			</View>
		);
	}
	if (courses.length) {
		return (
			<View className="gap-3">
				{courses.map((course) => (
					<CourseCard
						key={course.documentId}
						course={course}
						hasJwt={hasJwt}
						progress={progress[course.documentId] ?? null}
						onPress={() => router.push(`/courses/${course.slug}`)}
					/>
				))}
			</View>
		);
	}
	if (loading) return <CardSkeletonList count={2} cover label="Dersler yükleniyor" />;
	return <Text className="text-sm text-muted-foreground">Henüz yayımlanmış ders yok.</Text>;
}
