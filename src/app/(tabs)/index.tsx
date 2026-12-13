import { useRouter } from 'expo-router';
import { useScrollToTop } from 'expo-router/react-navigation';
import {
	ArrowRight,
	BarChart3,
	ClipboardCheck,
	FileText,
	GraduationCap,
	type LucideIcon,
	MessageCircle,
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
import { CourseCard } from '@/components/shared/course-card';
import { Console, SHADOW_FLOAT, SignalDot } from '@/components/shared/fx';
import { AnimatedProgress, Reveal } from '@/components/shared/motion';
import { SearchField } from '@/components/shared/search-field';
import { CardSkeletonList } from '@/components/shared/skeleton';
import { SectionHeading } from '@/components/shared/states';
import { Image } from '@/components/ui/image';
import {
	type ApiCourse,
	type ApiSubject,
	getCourseProgress,
	getPublishedCourses,
	getSubjects,
} from '@/lib/api';
import { type DenemeSummary, getDenemeler } from '@/lib/deneme';
import { DEFAULT_SLIDES, getHomeSlides, type Slide } from '@/lib/home';
import { invalidateRequestCache } from '@/lib/request-cache';
import { openExternalUrl, SITE_ORIGIN, toAppRoute } from '@/lib/routes';
import { subjectColor } from '@/lib/subject-style';
import { BRAND, useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { useJWT } from '@/stores/auth-store';

const CARD_GAP = 14;
const NO_PROGRESS: Record<string, number> = {};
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

const SAMPLE_TOPICS = [
	{ label: 'Üslü İfadeler', value: 83 },
	{ label: 'Çarpanlar ve Katlar', value: 60 },
	{ label: 'Kareköklü İfadeler', value: 25 },
];

/** Report bar color by score, as on the web: amber strong, blue middling, coral weak. */
function barColor(value: number) {
	if (value >= 75) return BRAND.lime;
	if (value >= 50) return BRAND.lilac;
	return BRAND.coral;
}

function SlideCard({
	slide,
	index,
	width,
	onOpen,
}: {
	slide: Slide;
	index: number;
	width: number;
	onOpen: (slide: Slide) => void;
}) {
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
function HomeHero({ slides }: { slides: Slide[] }) {
	const router = useRouter();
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
				<Text className="text-center font-display-bold text-[32px] leading-[36px] tracking-tight text-foreground">
					Ders izle, deneme çöz, eksiğini gör.
				</Text>
				<Text className="mt-3 text-center text-base leading-relaxed text-muted-foreground">
					5–12. sınıf için ücretsiz dersler ve denemeler. Kayıt gerekmez.
				</Text>
				<SearchField
					size="lg"
					testID="home-search"
					value={query}
					onChangeText={setQuery}
					onSubmit={search}
					placeholder="Bir konu ara: üslü ifadeler, fotosentez…"
					accessibilityLabel="Ders veya konu ara"
					className="mt-5 w-full"
				/>
			</View>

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
	// Progress belongs to the account that loaded it; another (or no) account sees none.
	const [progressState, setProgressState] = useState<{
		jwt: string;
		values: Record<string, number>;
	} | null>(null);
	const progress = jwt && progressState?.jwt === jwt ? progressState.values : NO_PROGRESS;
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

	useEffect(() => {
		let active = true;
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
			setProgressState({
				jwt,
				values: Object.fromEntries(entries.filter(Boolean) as [string, number][]),
			});
		});
		return () => {
			active = false;
		};
	}, [jwt, courses]);

	const exams = useMemo(() => denemeler.slice(0, 4), [denemeler]);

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

				{exams.length || !loaded ? (
					<View className="mb-8 px-5">
						<SectionHeading
							eyebrow="01 · Deneme laboratuvarı"
							title="Hazır olduğunda, sınava gir."
							description="Kayıt olmadan çöz. Netini hemen gör ve çalışman gereken konuları keşfet."
							actionLabel="Tüm denemeler"
							onAction={() => router.push('/deneme-sinavlari')}
						/>
						{exams.length ? (
							<View className="gap-3">
								{exams.map((deneme) => (
									<DenemeCard
										key={deneme.documentId}
										deneme={deneme}
										onPress={() => router.push(`/deneme-sinavlari/${deneme.slug}`)}
									/>
								))}
							</View>
						) : (
							<CardSkeletonList count={2} label="Denemeler yükleniyor" />
						)}
					</View>
				) : null}

				<View className="mb-8 px-5">
					<SectionHeading
						eyebrow="02 · Ders arşivi"
						title="Merak ettiğin yere başla."
						description="Konu anlatımlarını izle, quizlerle pekiştir ve kendi öğrenme ritmini oluştur."
						actionLabel="Tüm dersler"
						onAction={() => router.push('/courses')}
					/>
					{coursesFailed ? (
						<View className="items-start gap-3 rounded-2xl border border-border bg-card p-5">
							<Text className="text-sm leading-relaxed text-muted-foreground">
								Dersler şu anda yüklenemiyor. Bağlantını kontrol edip tekrar dene.
							</Text>
							<Pressable
								onPress={() => {
									setCoursesFailed(false);
									setLoaded(false);
									void load();
								}}
								accessibilityRole="button"
								className="flex-row items-center gap-2 rounded-full bg-primary px-4 py-2.5 active:bg-primary/90"
							>
								<RotateCw size={14} color={colors.primaryForeground} />
								<Text className="text-sm font-semibold text-primary-foreground">Tekrar dene</Text>
							</Pressable>
						</View>
					) : !loaded && !courses.length ? (
						<CardSkeletonList count={2} cover label="Dersler yükleniyor" />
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
						<Text className="text-sm text-muted-foreground">Henüz yayımlanmış ders yok.</Text>
					)}
				</View>

				{subjects.length ? (
					<View className="mb-8 px-5">
						<SectionHeading
							eyebrow="03 · Keşfet"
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

				<View className="mb-8 px-5">
					<View
						className="gap-4 rounded-[22px] border border-border bg-card p-6"
						style={SHADOW_FLOAT}
					>
						<View className="flex-row items-center gap-3">
							<View className="size-11 items-center justify-center rounded-xl bg-secondary">
								<GraduationCap size={22} color={colors.primary} />
							</View>
							<Text className="font-display text-base tracking-tight text-foreground">
								Çağlar Hoca kimdir?
							</Text>
						</View>
						<Text className="leading-relaxed text-muted-foreground">
							ODTÜ Fizik mezunu Çağlar Hoca, ortaokul ve lise öğrencilerine LGS, TYT, AYT ve okul
							sınavları için matematik dersi veriyor. Konuları ezberletmeden, "neden" ve "nasıl"
							sorularıyla anlatıyor; her öğrenciyle seviyesine ve hedefine göre ilerliyor.
						</Text>
						<Pressable
							onPress={() => router.push('/ozel-ders')}
							accessibilityRole="button"
							className="self-start rounded-xl bg-primary px-5 py-3 active:opacity-90"
						>
							<Text className="text-sm font-bold text-primary-foreground">Özel ders bilgisi</Text>
						</Pressable>
					</View>
				</View>

				<View className="px-5">
					<Reveal delay={120}>
						<Console contentClassName="gap-5 p-6">
							<View className="flex-row items-center gap-2 self-start rounded-full border border-bone/10 bg-bone/5 px-3 py-1.5">
								<SignalDot size={6} />
								<Text className="text-[11px] font-semibold tracking-[0.9px] text-lilac uppercase">
									Sonuçlar, tahmin değil
								</Text>
							</View>
							<Text className="font-display-bold text-[26px] leading-[30px] tracking-tight text-bone">
								Çocuğunuz nerede eksik, birlikte görün.
							</Text>
							<Text className="text-base leading-relaxed text-bone/65">
								Ücretsiz deneme çözüldükten sonra konu bazlı analiz hazırlanır. Yanlış sorular,
								izlenmesi gereken dersler ve sıradaki adım tek bir raporda buluşur.
							</Text>

							<View className="gap-4 rounded-2xl border border-bone/10 bg-bone/5 p-4">
								<View className="border-b border-bone/10 pb-3">
									<Text className="text-[10px] font-semibold tracking-[0.9px] text-bone/45 uppercase">
										Örnek rapor · Konu analizi
									</Text>
									<Text className="mt-1 font-display text-base tracking-tight text-bone">
										Konu bazlı başarı
									</Text>
								</View>
								{SAMPLE_TOPICS.map((topic) => (
									<View key={topic.label} className="gap-1.5">
										<View className="flex-row justify-between">
											<Text className="text-sm font-medium text-bone/85">{topic.label}</Text>
											<Text className="text-xs font-semibold text-bone/60">%{topic.value}</Text>
										</View>
										<AnimatedProgress
											progress={topic.value}
											className="h-2"
											trackClassName="bg-bone/10"
											color={barColor(topic.value)}
											accessibilityLabel={`${topic.label} başarısı`}
										/>
									</View>
								))}
								<View className="rounded-xl border border-bone/10 bg-bone/5 p-3">
									<Text className="mb-1 text-[10px] font-semibold tracking-[0.9px] text-lilac uppercase">
										Öğretmen notu
									</Text>
									<Text className="text-sm leading-relaxed text-bone/75">
										“Önce kareköklü ifadelere odaklanalım. Ardından sadeleştirme videosunu birlikte
										izleyelim.”
									</Text>
								</View>
							</View>

							<View className="gap-3">
								<Pressable
									onPress={() => router.push('/deneme-sinavlari')}
									accessibilityRole="button"
									className="flex-row items-center justify-center rounded-xl bg-violet py-3.5 active:opacity-90"
								>
									<Text className="text-sm font-bold text-white">Ücretsiz deneme çöz</Text>
								</Pressable>
								<Pressable
									onPress={() => router.push('/ozel-ders')}
									accessibilityRole="button"
									className="flex-row items-center justify-center gap-2 rounded-xl border border-bone/15 bg-bone/5 py-3.5 active:bg-bone/10"
								>
									<MessageCircle size={16} color={BRAND.bone} />
									<Text className="text-sm font-bold text-bone">Birlikte değerlendirelim</Text>
								</Pressable>
								<Pressable
									onPress={() => openExternalUrl(`${SITE_ORIGIN}/ornek-deneme-raporu.pdf`)}
									accessibilityRole="link"
									className="flex-row items-center justify-center gap-2 py-1 active:opacity-70"
								>
									<FileText size={15} color={BRAND.lilac} />
									<Text className="text-sm font-semibold text-lilac">
										Örnek PDF raporu inceleyin
									</Text>
								</Pressable>
							</View>
						</Console>
					</Reveal>
				</View>

				<View className="mt-8 px-5">
					<View className="gap-5 rounded-3xl bg-primary p-7">
						<View className="gap-2">
							<Text className="font-display-bold text-[24px] leading-[29px] tracking-tight text-primary-foreground">
								Bugün bir deneme çöz, eksiğini gör.
							</Text>
							<Text className="text-base leading-relaxed text-primary-foreground/90">
								Ücretsiz, kayıt gerekmez. Bitirince netin ve konu raporun hazır.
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
