import { useLocalSearchParams, useRouter } from 'expo-router';
import { useScrollToTop } from 'expo-router/react-navigation';
import { BookOpen, GraduationCap, SlidersHorizontal } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { LessonResults } from '@/components/features/course/lesson-results';
import { CourseCard } from '@/components/shared/course-card';
import { Reveal } from '@/components/shared/motion';
import { SearchField } from '@/components/shared/search-field';
import { CardSkeletonList } from '@/components/shared/skeleton';
import { EmptyState } from '@/components/shared/states';
import { useCourseProgress } from '@/hooks/use-course-progress';
import { useLessonSearch } from '@/hooks/use-lesson-search';
import { type ApiCourse, getPublishedCourses } from '@/lib/api';
import { selectionFeedback } from '@/lib/haptics';
import { invalidateRequestCache } from '@/lib/request-cache';
import { gradeNumber } from '@/lib/subject-style';
import { useThemeColors } from '@/lib/theme';
import { cn, normalizeTurkish } from '@/lib/utils';
import { trSlug } from '@/lib/yazili';
import { useJWT, useUser } from '@/stores/auth-store';

const ALL_GRADES = 'Tüm Sınıflar';
const ALL_SUBJECTS = 'Tüm Konular';

/** "10. Sınıf" sorts after "9. Sınıf": by the number the title starts with. */
function byGradeNumber(a: string, b: string) {
	return (Number.parseInt(a, 10) || 0) - (Number.parseInt(b, 10) || 0);
}

/** The published courses, with the list's loading, failure and pull-to-refresh state. */
function useCourseList() {
	const [courses, setCourses] = useState<ApiCourse[]>([]);
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const [failed, setFailed] = useState(false);

	/** Fetches the list; every state update happens once the answer is in. */
	const load = useCallback(
		() =>
			getPublishedCourses()
				.then(
					(result) => {
						setCourses(result);
						setFailed(false);
					},
					() => setFailed(true),
				)
				.finally(() => setLoading(false)),
		[],
	);

	useEffect(() => {
		void load();
	}, [load]);

	const retry = useCallback(() => {
		setLoading(true);
		setFailed(false);
		void load();
	}, [load]);

	/** Pull to refresh: drop the cached answers so the list really reloads. */
	const refresh = useCallback(async () => {
		setRefreshing(true);
		invalidateRequestCache();
		await load();
		setRefreshing(false);
	}, [load]);

	return { courses, loading, failed, refreshing, retry, refresh };
}

export default function CoursesScreen() {
	const router = useRouter();
	const colors = useThemeColors();
	const jwt = useJWT();
	const { courses, loading, failed, refreshing, retry, refresh } = useCourseList();
	const progress = useCourseProgress(courses, jwt);
	const { q, sinif, ders, istek } = useLocalSearchParams<{
		q?: string;
		sinif?: string;
		ders?: string;
		/** Changes with every tap on a shortcut, so the same one works again after "Temizle". */
		istek?: string;
	}>();
	const [query, setQuery] = useState(typeof q === 'string' ? q : '');
	const [filtersOpen, setFiltersOpen] = useState(false);
	const [grade, setGrade] = useState(ALL_GRADES);
	const ownGrade = useUser()?.sinif ?? null;
	const [subject, setSubject] = useState(ALL_SUBJECTS);
	const listRef = useRef<FlatList<ApiCourse>>(null);
	// Tapping the active tab again scrolls back to the top.
	useScrollToTop(listRef);

	// A search from the home screen arrives as ?q=; apply it even when the tab is already open.
	// Adjusted while rendering (React's pattern for state that follows a prop), not in an effect.
	const [appliedQ, setAppliedQ] = useState(q);
	if (q !== appliedQ) {
		setAppliedQ(q);
		if (typeof q === 'string') setQuery(q);
	}

	const grades = useMemo(
		() =>
			[...new Set(courses.flatMap((course) => (course.grades ?? []).map((g) => g.title)))].sort(
				byGradeNumber,
			),
		[courses],
	);
	/** "8" → the grade's title in the filter ("8. Sınıf"), once the courses are in. */
	const gradeTitle = (number: string | number | null | undefined) =>
		grades.find((title) => gradeNumber(title) === Number(number)) ?? null;
	// ?sinif= comes from the shortcuts to the student's own grade; applied like ?q= above.
	const [appliedSinif, setAppliedSinif] = useState<string>();
	const sinifRequest = sinif ? `${sinif}/${istek ?? ''}` : undefined;
	const requestedGrade = sinifRequest !== appliedSinif ? gradeTitle(sinif) : null;
	if (requestedGrade) {
		setAppliedSinif(sinifRequest);
		setGrade(requestedGrade);
	}
	const suggestedGrade = grade === ALL_GRADES ? gradeTitle(ownGrade) : null;
	const subjects = useMemo(
		() => [...new Set(courses.map((course) => course.subject?.title).filter(Boolean))],
		[courses],
	) as string[];
	// ?ders= names a subject by its title or its address ("fen-bilimleri").
	const [appliedDers, setAppliedDers] = useState<string>();
	const requestedSubject =
		ders && ders !== appliedDers
			? subjects.find((title) => trSlug(title) === trSlug(ders))
			: undefined;
	if (requestedSubject) {
		setAppliedDers(ders);
		setSubject(requestedSubject);
	}

	const filtered = useMemo(() => {
		const needle = normalizeTurkish(query.trim());
		return courses.filter((course) => {
			if (grade !== ALL_GRADES && !(course.grades ?? []).some((g) => g.title === grade))
				return false;
			if (subject !== ALL_SUBJECTS && course.subject?.title !== subject) return false;
			if (!needle) return true;
			const haystack = normalizeTurkish(`${course.title} ${course.description}`);
			return haystack.includes(needle);
		});
	}, [courses, query, grade, subject]);

	const { lessons: lessonHits, searching } = useLessonSearch(query);
	const lessons = lessonHits.filter(
		(hit) =>
			(grade === ALL_GRADES || hit.grades.includes(gradeNumber(grade) ?? 0)) &&
			(subject === ALL_SUBJECTS || hit.subject?.title === subject),
	);

	const activeFilters = (grade !== ALL_GRADES ? 1 : 0) + (subject !== ALL_SUBJECTS ? 1 : 0);
	const narrowed = activeFilters > 0 || query.trim().length > 0;
	const clearAll = () => {
		setQuery('');
		setGrade(ALL_GRADES);
		setSubject(ALL_SUBJECTS);
	};

	return (
		<FlatList
			ref={listRef}
			testID="courses-list"
			className="flex-1"
			data={loading ? [] : filtered}
			keyExtractor={(course) => course.documentId}
			contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}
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
			ListHeaderComponent={
				<View className="mb-1 gap-3">
					<View className="flex-row items-center gap-2">
						<SearchField
							testID="courses-search"
							value={query}
							onChangeText={setQuery}
							placeholder="Ders veya konu ara…"
							accessibilityLabel="Ders ara"
							className="flex-1"
						/>
						<FilterToggle
							open={filtersOpen}
							activeFilters={activeFilters}
							onPress={() => setFiltersOpen((open) => !open)}
						/>
					</View>

					{filtersOpen ? (
						<Reveal>
							<View className="gap-3 rounded-2xl border border-border bg-card p-4">
								<FilterRow
									label="Sınıf"
									options={[ALL_GRADES, ...grades]}
									value={grade}
									onChange={setGrade}
								/>
								<FilterRow
									label="Konu"
									options={[ALL_SUBJECTS, ...subjects]}
									value={subject}
									onChange={setSubject}
								/>
							</View>
						</Reveal>
					) : null}

					{suggestedGrade && ownGrade ? (
						<GradeSuggestion grade={ownGrade} onAccept={() => setGrade(suggestedGrade)} />
					) : null}

					{loading || failed ? null : (
						<CourseCount
							shown={filtered.length}
							total={courses.length}
							lessons={lessons.length}
							narrowed={narrowed}
							onClear={clearAll}
						/>
					)}

					{lessons.length ? <LessonResults key={query.trim()} lessons={lessons} /> : null}
				</View>
			}
			ListEmptyComponent={
				// Lessons found are above; without them the list isn't empty until the search answers.
				lessons.length && !loading && !failed ? undefined : (
					<CourseListEmpty
						loading={loading || (searching && !failed && courses.length > 0)}
						failed={failed}
						narrowed={narrowed}
						onRetry={retry}
						onClear={clearAll}
					/>
				)
			}
			renderItem={({ item }) => (
				<CourseCard
					course={item}
					hasJwt={!!jwt}
					progress={progress[item.documentId] ?? null}
					onPress={() => router.push(`/courses/${item.slug}`)}
				/>
			)}
		/>
	);
}

function FilterToggle({
	open,
	activeFilters,
	onPress,
}: Readonly<{ open: boolean; activeFilters: number; onPress: () => void }>) {
	const colors = useThemeColors();
	const highlighted = open || activeFilters > 0;
	return (
		<Pressable
			testID="courses-filter-toggle"
			accessibilityRole="button"
			accessibilityLabel={activeFilters ? `Filtreler, ${activeFilters} seçili` : 'Filtreler'}
			accessibilityState={{ expanded: open }}
			onPress={onPress}
			className={cn(
				'size-12 items-center justify-center rounded-xl border active:opacity-70',
				highlighted ? 'border-primary bg-primary/10' : 'border-input bg-card',
			)}
		>
			<SlidersHorizontal size={18} color={highlighted ? colors.primary : colors.mutedForeground} />
			{activeFilters ? (
				<View className="absolute -top-1.5 -right-1.5 size-5 items-center justify-center rounded-full bg-primary">
					<Text className="text-[11px] font-bold text-primary-foreground">{activeFilters}</Text>
				</View>
			) : null}
		</Pressable>
	);
}

/** Offers the filter for the member's own grade. */
function GradeSuggestion({
	grade,
	onAccept,
}: Readonly<{ grade: string | number; onAccept: () => void }>) {
	const colors = useThemeColors();
	return (
		<View className="flex-row flex-wrap items-center gap-x-1.5 gap-y-1">
			<GraduationCap size={16} color={colors.primary} />
			<Text className="text-sm text-muted-foreground">{grade}. sınıftasın.</Text>
			<Pressable onPress={onAccept} accessibilityRole="button" hitSlop={8}>
				<Text className="text-sm font-semibold text-primary">
					Sadece {grade}. sınıf derslerini göster
				</Text>
			</Pressable>
		</View>
	);
}

function CourseCount({
	shown,
	total,
	lessons,
	narrowed,
	onClear,
}: Readonly<{
	shown: number;
	total: number;
	/** Lessons the search found in any course. */
	lessons: number;
	narrowed: boolean;
	onClear: () => void;
}>) {
	return (
		<View className="min-h-8 flex-row items-center justify-between">
			<Text testID="courses-count" className="text-sm text-muted-foreground">
				{narrowed ? `${shown} / ${total} ders` : `${total} ders`}
				{lessons ? ` · ${lessons} konu` : ''}
			</Text>
			{narrowed ? (
				<Pressable
					onPress={onClear}
					accessibilityRole="button"
					hitSlop={8}
					className="rounded-full px-3 py-1.5 active:bg-muted"
				>
					<Text className="text-sm font-semibold text-primary">Temizle</Text>
				</Pressable>
			) : null}
		</View>
	);
}

/** What the list shows instead of courses: loading, failed, nothing found or nothing published. */
function CourseListEmpty({
	loading,
	failed,
	narrowed,
	onRetry,
	onClear,
}: Readonly<{
	loading: boolean;
	failed: boolean;
	narrowed: boolean;
	onRetry: () => void;
	onClear: () => void;
}>) {
	if (loading) return <CardSkeletonList cover label="Dersler yükleniyor" />;
	if (failed) {
		return (
			<EmptyState
				icon={BookOpen}
				title="Dersler yüklenemedi"
				description="Lütfen bağlantını kontrol edip tekrar dene."
				actionLabel="Tekrar Dene"
				onAction={onRetry}
			/>
		);
	}
	if (narrowed) {
		return (
			<EmptyState
				icon={BookOpen}
				title="Ders bulunamadı"
				description="Aramana veya filtrelerine uyan ders yok."
				actionLabel="Filtreleri temizle"
				onAction={onClear}
			/>
		);
	}
	return (
		<EmptyState
			icon={BookOpen}
			title="Henüz ders yok"
			description="Yeni dersler eklendiğinde burada görünecek."
		/>
	);
}

function FilterRow({
	label,
	options,
	value,
	onChange,
}: Readonly<{
	label: string;
	options: string[];
	value: string;
	onChange: (next: string) => void;
}>) {
	return (
		<View className="gap-2">
			<Text className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
				{label}
			</Text>
			<ScrollView
				horizontal
				accessibilityRole="radiogroup"
				accessibilityLabel={label}
				showsHorizontalScrollIndicator={false}
				keyboardShouldPersistTaps="handled"
				contentContainerStyle={{ gap: 8 }}
			>
				{options.map((option) => (
					<Pressable
						key={option}
						onPress={() => {
							if (option !== value) selectionFeedback();
							onChange(option);
						}}
						accessibilityRole="radio"
						accessibilityState={{ checked: option === value }}
						aria-checked={option === value}
						className={cn(
							'rounded-full border px-3.5 py-2 active:opacity-70',
							option === value ? 'border-primary bg-primary' : 'border-input bg-card',
						)}
					>
						<Text
							className={cn(
								'text-[13px] font-semibold',
								option === value ? 'text-primary-foreground' : 'text-foreground',
							)}
						>
							{option}
						</Text>
					</Pressable>
				))}
			</ScrollView>
		</View>
	);
}
