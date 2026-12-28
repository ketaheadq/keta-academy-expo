import { useLocalSearchParams, useRouter } from 'expo-router';
import { useScrollToTop } from 'expo-router/react-navigation';
import { BookOpen, GraduationCap, SlidersHorizontal } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { CourseCard } from '@/components/shared/course-card';
import { Reveal } from '@/components/shared/motion';
import { SearchField } from '@/components/shared/search-field';
import { CardSkeletonList } from '@/components/shared/skeleton';
import { EmptyState } from '@/components/shared/states';
import { type ApiCourse, getCourseProgress, getPublishedCourses } from '@/lib/api';
import { selectionFeedback } from '@/lib/haptics';
import { invalidateRequestCache } from '@/lib/request-cache';
import { gradeNumber } from '@/lib/subject-style';
import { useThemeColors } from '@/lib/theme';
import { cn, normalizeTurkish } from '@/lib/utils';
import { useJWT, useUser } from '@/stores/auth-store';

const ALL_GRADES = 'Tüm Sınıflar';
const NO_PROGRESS: Record<string, number> = {};
const ALL_SUBJECTS = 'Tüm Konular';

/** "10. Sınıf" sorts after "9. Sınıf": by the number the title starts with. */
function byGradeNumber(a: string, b: string) {
	return (Number.parseInt(a, 10) || 0) - (Number.parseInt(b, 10) || 0);
}

export default function CoursesScreen() {
	const router = useRouter();
	const colors = useThemeColors();
	const jwt = useJWT();
	const [courses, setCourses] = useState<ApiCourse[]>([]);
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const [failed, setFailed] = useState(false);
	// Progress belongs to the account that loaded it; another (or no) account sees none.
	const [progressState, setProgressState] = useState<{
		jwt: string;
		values: Record<string, number>;
	} | null>(null);
	const progress = jwt && progressState?.jwt === jwt ? progressState.values : NO_PROGRESS;
	const { q, sinif } = useLocalSearchParams<{ q?: string; sinif?: string }>();
	const [query, setQuery] = useState(typeof q === 'string' ? q : '');
	const [filtersOpen, setFiltersOpen] = useState(false);
	const [grade, setGrade] = useState(ALL_GRADES);
	const ownGrade = useUser()?.sinif ?? null;
	const [subject, setSubject] = useState(ALL_SUBJECTS);
	const listRef = useRef<FlatList<ApiCourse>>(null);
	// Tapping the active tab again scrolls back to the top.
	useScrollToTop(listRef);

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

	// A search from the home screen arrives as ?q=; apply it even when the tab is already open.
	// Adjusted while rendering (React's pattern for state that follows a prop), not in an effect.
	const [appliedQ, setAppliedQ] = useState(q);
	if (q !== appliedQ) {
		setAppliedQ(q);
		if (typeof q === 'string') setQuery(q);
	}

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
	const requestedGrade = sinif && sinif !== appliedSinif ? gradeTitle(sinif) : null;
	if (requestedGrade) {
		setAppliedSinif(sinif);
		setGrade(requestedGrade);
	}
	const suggestedGrade = grade === ALL_GRADES ? gradeTitle(ownGrade) : null;
	const subjects = useMemo(
		() => [...new Set(courses.map((course) => course.subject?.title).filter(Boolean))],
		[courses],
	) as string[];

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
						<Pressable
							testID="courses-filter-toggle"
							accessibilityRole="button"
							accessibilityLabel={
								activeFilters ? `Filtreler, ${activeFilters} seçili` : 'Filtreler'
							}
							accessibilityState={{ expanded: filtersOpen }}
							onPress={() => setFiltersOpen((open) => !open)}
							className={cn(
								'size-12 items-center justify-center rounded-xl border active:opacity-70',
								filtersOpen || activeFilters
									? 'border-primary bg-primary/10'
									: 'border-input bg-card',
							)}
						>
							<SlidersHorizontal
								size={18}
								color={filtersOpen || activeFilters ? colors.primary : colors.mutedForeground}
							/>
							{activeFilters ? (
								<View className="absolute -top-1.5 -right-1.5 size-5 items-center justify-center rounded-full bg-primary">
									<Text className="text-[11px] font-bold text-primary-foreground">
										{activeFilters}
									</Text>
								</View>
							) : null}
						</Pressable>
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

					{suggestedGrade ? (
						<View className="flex-row flex-wrap items-center gap-x-1.5 gap-y-1">
							<GraduationCap size={16} color={colors.primary} />
							<Text className="text-sm text-muted-foreground">{ownGrade}. sınıftasın.</Text>
							<Pressable
								onPress={() => setGrade(suggestedGrade)}
								accessibilityRole="button"
								hitSlop={8}
							>
								<Text className="text-sm font-semibold text-primary">
									Sadece {ownGrade}. sınıf derslerini göster
								</Text>
							</Pressable>
						</View>
					) : null}

					{loading || failed ? null : (
						<View className="min-h-8 flex-row items-center justify-between">
							<Text testID="courses-count" className="text-sm text-muted-foreground">
								{narrowed
									? `${filtered.length} / ${courses.length} ders`
									: `${courses.length} ders`}
							</Text>
							{narrowed ? (
								<Pressable
									onPress={clearAll}
									accessibilityRole="button"
									hitSlop={8}
									className="rounded-full px-3 py-1.5 active:bg-muted"
								>
									<Text className="text-sm font-semibold text-primary">Temizle</Text>
								</Pressable>
							) : null}
						</View>
					)}
				</View>
			}
			ListEmptyComponent={
				loading ? (
					<CardSkeletonList cover label="Dersler yükleniyor" />
				) : failed ? (
					<EmptyState
						icon={BookOpen}
						title="Dersler yüklenemedi"
						description="Lütfen bağlantını kontrol edip tekrar dene."
						actionLabel="Tekrar Dene"
						onAction={retry}
					/>
				) : narrowed ? (
					<EmptyState
						icon={BookOpen}
						title="Ders bulunamadı"
						description="Aramana veya filtrelerine uyan ders yok."
						actionLabel="Filtreleri temizle"
						onAction={clearAll}
					/>
				) : (
					<EmptyState
						icon={BookOpen}
						title="Henüz ders yok"
						description="Yeni dersler eklendiğinde burada görünecek."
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

function FilterRow({
	label,
	options,
	value,
	onChange,
}: {
	label: string;
	options: string[];
	value: string;
	onChange: (next: string) => void;
}) {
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
