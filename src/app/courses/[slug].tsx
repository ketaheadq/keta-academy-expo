import { Link, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import {
	BookOpen,
	CheckCircle,
	Circle,
	Clock,
	GraduationCap,
	Share2,
	Target,
} from 'lucide-react-native';
import { type ComponentRef, type ReactNode, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Share, Text, View } from 'react-native';
import { LessonAttachments } from '@/components/features/course/lesson-attachments';
import QuizModal from '@/components/features/quiz/quiz-modal';
import { InlineLink, LinkChip } from '@/components/features/yazili/yazili-parts';
import { Reveal } from '@/components/shared/motion';
import { PrintablePdfButton } from '@/components/shared/printable-pdf-button';
import { RichText } from '@/components/shared/rich-text';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { YouTubePlayer } from '@/components/shared/youtube-player';
import { Image } from '@/components/ui/image';
import { useAsync } from '@/hooks/use-async';
import {
	type ApiQuiz,
	getCourse,
	getCourseLessons,
	getLessonChannel,
	getUserLessonProgress,
	mediaUrl,
	startCourse,
	updateLessonProgress,
} from '@/lib/api';
import { getLessonExams } from '@/lib/deneme';
import { appHref, openExternalUrl, SITE_ORIGIN, withAppReturn } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import { cn, formatDuration } from '@/lib/utils';
import { dersPath, sinifLabel, yaziliForCourse, yaziliLabel, yaziliPath } from '@/lib/yazili';
import { useJWT } from '@/stores/auth-store';

async function loadCourse(slug: string, jwt: string | null) {
	const course = await getCourse(slug);
	if (!course) return null;
	const links = await getCourseLessons(course.slug);
	const [exams, yazililar] = await Promise.all([
		getLessonExams(links.map((link) => link.lesson.documentId)),
		yaziliForCourse(course),
	]);
	let completed: string[] = [];
	if (jwt) {
		// Opening a course while signed in counts as starting it (shows up in /derslerim).
		startCourse(course.documentId, jwt).catch(() => {});
		const rows = await getUserLessonProgress(undefined, jwt);
		completed = rows.filter((row) => row.isCompleted).map((row) => row.documentId);
	}
	return { course, links, exams, yazililar, completed };
}

type CourseData = NonNullable<Awaited<ReturnType<typeof loadCourse>>>;
type CourseLink = CourseData['links'][number];

export default function CourseDetailScreen() {
	const router = useRouter();
	const { slug, ders_ismi } = useLocalSearchParams<{ slug: string; ders_ismi?: string }>();
	const jwt = useJWT();
	const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
	const [extraCompleted, setExtraCompleted] = useState<string[]>([]);
	const [activeQuiz, setActiveQuiz] = useState<ApiQuiz | null>(null);
	const [completingId, setCompletingId] = useState<string | null>(null);
	const [progressError, setProgressError] = useState(false);

	const { data, loading, error, reload } = useAsync(() => {
		// Navigating to another course starts from a clean local state.
		setExtraCompleted([]);
		setActiveQuiz(null);
		return loadCourse(slug, jwt);
	}, [slug, jwt]);

	const completedIds = useMemo(() => {
		const set = new Set(data?.completed ?? []);
		for (const id of extraCompleted) set.add(id);
		return set;
	}, [data, extraCompleted]);

	if (loading) {
		return (
			<>
				<Stack.Screen options={{ title: 'Ders' }} />
				<LoadingState label="Ders yükleniyor..." />
			</>
		);
	}

	if (error) {
		return (
			<>
				<Stack.Screen options={{ title: 'Ders' }} />
				<ErrorState message={error} onRetry={reload} />
			</>
		);
	}

	if (!data) {
		return (
			<>
				<Stack.Screen options={{ title: 'Ders' }} />
				<View className="flex-1 justify-center">
					<EmptyState
						title="Aradığınız ders bulunamadı."
						actionLabel="Ana Sayfaya Dön"
						onAction={() => router.replace('/')}
					/>
				</View>
			</>
		);
	}

	const { course, links, exams, yazililar } = data;
	const matchedIndex = links.findIndex((link) => link.lesson.slug === ders_ismi);
	const currentIndex = Math.max(matchedIndex, 0);
	const current = links[currentIndex]?.lesson;
	const totalLessons = links.length;
	const exam = current ? exams[current.documentId] : undefined;
	const coursePath = `/courses/${encodeURIComponent(slug)}${
		ders_ismi ? `?ders_ismi=${encodeURIComponent(ders_ismi)}` : ''
	}`;
	const loginHref = withAppReturn('/giris', coursePath);

	const goToSignIn = () => router.push(loginHref);

	const selectLesson = (index: number) => {
		const link = links[index];
		if (!link) return;
		router.setParams({ ders_ismi: link.lesson.slug });
		scrollRef.current?.scrollTo({ y: 0, animated: true });
	};

	const markComplete = async (documentId: string) => {
		if (!jwt || completedIds.has(documentId) || completingId) return;
		setCompletingId(documentId);
		setProgressError(false);
		try {
			await updateLessonProgress(documentId, true, jwt);
			setExtraCompleted((prev) => (prev.includes(documentId) ? prev : [...prev, documentId]));
		} catch (cause) {
			console.error('Could not update lesson progress', cause);
			setProgressError(true);
		} finally {
			setCompletingId(null);
		}
	};

	const shareLesson = () => {
		if (!current) return;
		const url = `${SITE_ORIGIN}/dersler/${encodeURIComponent(slug)}?ders_ismi=${encodeURIComponent(current.slug)}`;
		// Closing the share sheet is not an error.
		Share.share({ message: `${current.title} — ${url}` }).catch(() => {});
	};

	const openQuiz = (quiz: ApiQuiz) => {
		if (!jwt) {
			goToSignIn();
			return;
		}
		setActiveQuiz(quiz);
	};

	return (
		<>
			<Stack.Screen options={{ title: course.title }} />
			<ScrollView ref={scrollRef} className="flex-1">
				<View className="gap-6 p-4">
					{jwt ? null : <SignInNote onSignIn={goToSignIn} />}

					{current ? (
						<Reveal key={current.documentId} delay={40}>
							<LessonCard
								courseSlug={course.slug}
								lesson={current}
								exam={exam}
								index={currentIndex}
								total={totalLessons}
								returnTo={coursePath}
								onSelect={selectLesson}
								onEnded={() => void markComplete(current.documentId)}
								onQuiz={openQuiz}
								onShare={shareLesson}
							>
								<CompletionButton
									signedIn={Boolean(jwt)}
									complete={completedIds.has(current.documentId)}
									saving={Boolean(completingId)}
									onSignIn={goToSignIn}
									onComplete={() => void markComplete(current.documentId)}
								/>
							</LessonCard>
						</Reveal>
					) : null}

					{progressError ? (
						<View className="rounded-xl bg-destructive/10 p-3">
							<Text className="text-sm text-destructive">
								İlerleme kaydedilemedi. Bağlantını kontrol edip tekrar dene.
							</Text>
						</View>
					) : null}

					<Reveal delay={100}>
						<AboutCard course={course} totalLessons={totalLessons} />
					</Reveal>

					<Reveal delay={160}>
						<LessonList
							links={links}
							currentIndex={currentIndex}
							completedIds={completedIds}
							onSelect={selectLesson}
						/>
					</Reveal>

					{yazililar.length ? <YaziliLinks title={course.title} groups={yazililar} /> : null}
				</View>
			</ScrollView>
			{activeQuiz && jwt ? (
				<QuizModal
					key={activeQuiz.documentId}
					visible
					quiz={activeQuiz}
					jwt={jwt}
					onClose={() => setActiveQuiz(null)}
				/>
			) : null}
		</>
	);
}

function InfoRow({ icon: Icon, text }: Readonly<{ icon: LucideIcon; text: string }>) {
	const colors = useThemeColors();
	return (
		<View className="flex-row items-center gap-2">
			<Icon size={16} color={colors.mutedForeground} />
			<Text className="flex-1 text-sm text-muted-foreground">{text}</Text>
		</View>
	);
}

function SignInNote({ onSignIn }: Readonly<{ onSignIn: () => void }>) {
	return (
		<View className="rounded-xl border border-primary/30 bg-primary/10 p-4">
			<Text className="text-sm text-primary">
				<Text className="font-bold">Not:</Text> İlerlemeni kaydetmek için{' '}
				<Text className="text-primary underline" onPress={onSignIn}>
					giriş yap
				</Text>
				.
			</Text>
		</View>
	);
}

/** Whose video it is: most lesson videos belong to other teachers' channels. */
function VideoCredit({
	courseSlug,
	lessonSlug,
}: Readonly<{ courseSlug: string; lessonSlug: string }>) {
	// The lesson card is remounted per lesson, so this is never another lesson's channel.
	const { data: channel } = useAsync(
		() => getLessonChannel(courseSlug, lessonSlug).catch(() => null),
		[courseSlug, lessonSlug],
	);
	return (
		<Text testID="video-credit" className="mt-2 text-xs leading-5 text-muted-foreground">
			{channel ? (
				<>
					Video:{' '}
					<Text
						accessibilityRole="link"
						className="font-semibold text-foreground underline"
						onPress={() => openExternalUrl(channel.url)}
					>
						{channel.name}
					</Text>{' '}
					(YouTube). Hakları kanal sahibine aittir.
				</>
			) : (
				'Video, yayınlandığı YouTube kanalından gösterilir; hakları kanal sahibine aittir.'
			)}
		</Text>
	);
}

/** The open lesson: video, text, attachments, its exam and quiz. `children` is the completion button. */
function LessonCard({
	courseSlug,
	lesson,
	exam,
	index,
	total,
	returnTo,
	onSelect,
	onEnded,
	onQuiz,
	onShare,
	children,
}: Readonly<{
	courseSlug: string;
	lesson: CourseLink['lesson'];
	exam?: CourseData['exams'][string];
	index: number;
	total: number;
	returnTo: string;
	onSelect: (index: number) => void;
	onEnded: () => void;
	onQuiz: (quiz: ApiQuiz) => void;
	onShare: () => void;
	children: ReactNode;
}>) {
	const colors = useThemeColors();
	const quiz = lesson.quiz?.questions?.length ? lesson.quiz : null;
	return (
		<View className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm shadow-black/5">
			<YouTubePlayer
				key={lesson.documentId}
				videoURL={lesson.videoURL}
				title={lesson.title}
				height={220}
				onEnded={onEnded}
			/>
			<View className="gap-4 p-4">
				<View>
					{/* The video's cover already shows the title. */}
					{lesson.videoURL ? null : (
						<Text className="font-display text-lg tracking-tight text-foreground">
							{lesson.title}
						</Text>
					)}
					<Text className="mt-1 text-muted-foreground">{lesson.description}</Text>
					{lesson.videoURL ? (
						<VideoCredit courseSlug={courseSlug} lessonSlug={lesson.slug} />
					) : null}
				</View>

				<RichText blocks={lesson.content} />

				<LessonAttachments attachments={lesson.attachments} />

				{exam ? (
					<Link href={`/deneme-sinavlari/${exam.slug}`} asChild>
						<Pressable
							accessibilityRole="link"
							className="flex-row items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 p-3 active:bg-primary/20"
						>
							<Target size={16} color={colors.primary} />
							<Text className="flex-1 text-sm font-medium text-primary">
								Bu konunun mini denemesini çöz: {exam.baslik}
							</Text>
						</Pressable>
					</Link>
				) : null}

				<View className="flex-row flex-wrap items-center gap-2">
					<Pressable
						disabled={index === 0}
						onPress={() => onSelect(index - 1)}
						accessibilityRole="button"
						className={cn(
							'rounded-xl border border-input bg-card px-5 py-2.5 active:bg-muted',
							index === 0 && 'opacity-40',
						)}
					>
						<Text className="text-sm font-semibold text-foreground">Önceki</Text>
					</Pressable>
					<Pressable
						disabled={index >= total - 1}
						onPress={() => onSelect(index + 1)}
						accessibilityRole="button"
						className={cn(
							'rounded-xl border border-input bg-card px-5 py-2.5 active:bg-muted',
							index >= total - 1 && 'opacity-40',
						)}
					>
						<Text className="text-sm font-semibold text-foreground">Sonraki</Text>
					</Pressable>

					{children}

					{quiz ? (
						<Pressable
							onPress={() => onQuiz(quiz)}
							testID="lesson-quiz"
							accessibilityRole="button"
							className="flex-row items-center gap-2 rounded-xl border border-input bg-secondary px-5 py-2.5 active:bg-primary/10"
						>
							<Target size={16} color={colors.secondaryForeground} />
							<Text className="text-sm font-semibold text-secondary-foreground">Quiz Çöz</Text>
						</Pressable>
					) : null}

					<Pressable
						testID="lesson-share"
						onPress={onShare}
						accessibilityRole="button"
						accessibilityLabel="Dersi paylaş"
						className="flex-row items-center gap-2 rounded-xl border border-input bg-card px-5 py-2.5 active:bg-muted"
					>
						<Share2 size={16} color={colors.foreground} />
						<Text className="text-sm font-semibold text-foreground">Paylaş</Text>
					</Pressable>
				</View>
				{quiz ? (
					<PrintablePdfButton
						path={`learning/quizzes/${encodeURIComponent(quiz.documentId)}/pdf`}
						fileName={`ketalearn-${lesson.slug}-quiz.pdf`}
						label="Quiz PDF"
						signedOutLabel="Giriş yap, quizi PDF indir"
						returnTo={returnTo}
					/>
				) : null}
			</View>
		</View>
	);
}

/** Sign in, mark the lesson as completed, or show that it is. */
function CompletionButton({
	signedIn,
	complete,
	saving,
	onSignIn,
	onComplete,
}: Readonly<{
	signedIn: boolean;
	complete: boolean;
	saving: boolean;
	onSignIn: () => void;
	onComplete: () => void;
}>) {
	const colors = useThemeColors();
	if (!signedIn) {
		return (
			<Pressable
				accessibilityRole="button"
				onPress={onSignIn}
				className="rounded-xl border border-input bg-card px-5 py-2.5 active:bg-muted"
			>
				<Text className="text-sm font-semibold text-foreground">Giriş Yap</Text>
			</Pressable>
		);
	}
	if (complete) {
		return (
			<View className="flex-row items-center gap-2 rounded-xl bg-success/10 px-5 py-2.5">
				<CheckCircle size={16} color={colors.success} />
				<Text className="text-sm font-semibold text-success">Tamamlandı</Text>
			</View>
		);
	}
	return (
		<Pressable
			accessibilityRole="button"
			onPress={onComplete}
			disabled={saving}
			className="flex-row items-center gap-2 rounded-full bg-primary px-5 py-2.5 active:bg-primary/90 disabled:opacity-50"
		>
			<Circle size={16} color={colors.primaryForeground} />
			<Text className="text-sm font-semibold text-primary-foreground">
				{saving ? 'Kaydediliyor...' : 'Tamamlandı İşaretle'}
			</Text>
		</Pressable>
	);
}

function AboutCard({
	course,
	totalLessons,
}: Readonly<{ course: CourseData['course']; totalLessons: number }>) {
	const colors = useThemeColors();
	const thumbnail = mediaUrl(course.thumbnail?.url);
	return (
		<View className="rounded-3xl border border-border bg-card p-4 shadow-sm shadow-black/5">
			<View className="mb-3 flex-row items-center gap-2">
				<BookOpen size={20} color={colors.foreground} />
				<Text className="text-lg font-bold text-foreground">Bu Ders Hakkında</Text>
			</View>
			<Text className="mb-2 font-semibold text-foreground">Açıklama</Text>
			<Text className="mb-4 text-muted-foreground">{course.description}</Text>
			<View className="gap-2">
				{course.subject ? <InfoRow icon={Target} text={`Konu: ${course.subject.title}`} /> : null}
				<InfoRow
					icon={GraduationCap}
					text={`Sınıf: ${(course.grades ?? []).map((grade) => grade.title).join(', ')}`}
				/>
				{course.duration > 0 ? (
					<InfoRow icon={Clock} text={`Toplam Süre: ${formatDuration(course.duration)}`} />
				) : null}
				<InfoRow icon={BookOpen} text={`${totalLessons} Ders`} />
			</View>
			{thumbnail ? (
				<Image
					source={{ uri: thumbnail }}
					accessibilityLabel={course.thumbnail?.alternativeText || course.title}
					style={{ width: '100%', height: 192, borderRadius: 12, marginTop: 16 }}
				/>
			) : null}
		</View>
	);
}

function LessonList({
	links,
	currentIndex,
	completedIds,
	onSelect,
}: Readonly<{
	links: CourseLink[];
	currentIndex: number;
	completedIds: ReadonlySet<string>;
	onSelect: (index: number) => void;
}>) {
	const colors = useThemeColors();
	const totalLessons = links.length;
	const completedLessons = links.filter((link) => completedIds.has(link.lesson.documentId)).length;
	return (
		<View className="rounded-3xl border border-border bg-card p-4 shadow-sm shadow-black/5">
			<View className="flex-row items-center justify-between">
				<Text className="text-lg font-bold text-foreground">Konular</Text>
				<View className="rounded-full bg-muted px-2.5 py-1">
					<Text className="text-xs font-semibold text-muted-foreground">
						{completedLessons}/{totalLessons}
					</Text>
				</View>
			</View>
			<Text className="mt-1 mb-3 text-sm text-muted-foreground">
				Dersteki ilerlemenizi takip edin
			</Text>
			<View className="gap-2">
				{links.map((link, index) => {
					const lesson = link.lesson;
					const done = completedIds.has(lesson.documentId);
					const active = index === currentIndex;
					return (
						<Pressable
							accessibilityRole="button"
							key={lesson.documentId}
							onPress={() => onSelect(index)}
							accessibilityState={{ selected: active }}
							className={cn(
								'flex-row items-start gap-3 rounded-xl border-2 p-3',
								active
									? 'border-primary bg-primary/10'
									: 'border-transparent bg-card active:bg-muted',
							)}
						>
							<View className="mt-0.5">
								{done ? (
									<CheckCircle size={20} color={colors.success} />
								) : (
									<Circle size={20} color={colors.mutedForeground} />
								)}
							</View>
							<View className="flex-1">
								<View className="flex-row items-center gap-2">
									<Text className="flex-1 text-sm font-medium text-foreground" numberOfLines={1}>
										{index + 1}. {lesson.title}
									</Text>
									{lesson.quiz ? (
										<View className="rounded-full border border-input px-2 py-0.5">
											<Text className="text-xs text-muted-foreground">Quiz</Text>
										</View>
									) : null}
								</View>
								<Text className="mt-1 text-xs text-muted-foreground" numberOfLines={2}>
									{lesson.description}
								</Text>
							</View>
						</Pressable>
					);
				})}
			</View>
		</View>
	);
}

function YaziliLinks({
	title,
	groups,
}: Readonly<{ title: string; groups: CourseData['yazililar'] }>) {
	const [first] = groups;
	const severalGrades = groups.some((group) => group.sinif !== first.sinif);
	return (
		<View>
			<Text
				accessibilityRole="header"
				className="font-display text-lg tracking-tight text-foreground"
			>
				{title} yazılı soruları
			</Text>
			<Text className="mt-1 mb-3 text-sm leading-5 text-muted-foreground">
				Konuları izledikten sonra yazılıya özel seviye tespit sınavını kayıt olmadan çöz; bitince
				netini ve hangi konuları tekrar etmen gerektiğini gör.
			</Text>
			<View className="flex-row flex-wrap gap-2">
				{groups.map((group) => (
					<LinkChip
						key={yaziliPath(group)}
						href={appHref(yaziliPath(group))}
						label={
							severalGrades
								? `${sinifLabel(group.sinif)} ${yaziliLabel(group)}`
								: yaziliLabel(group)
						}
					/>
				))}
			</View>
			<Text className="mt-3">
				<InlineLink href={appHref(dersPath(first))}>
					{sinifLabel(first.sinif)} {first.ders} yazılılarının hepsi
				</InlineLink>
			</Text>
		</View>
	);
}
