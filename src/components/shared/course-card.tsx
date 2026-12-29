import { BookOpen, CheckCircle2, Clock, Play } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { SHADOW_FLOAT } from '@/components/shared/fx';
import { AnimatedProgress, Reveal } from '@/components/shared/motion';
import { Image } from '@/components/ui/image';
import { type ApiCourse, type ApiImage, mediaUrl } from '@/lib/api';
import { courseGradeNumbers, schoolLevel, subjectColor } from '@/lib/subject-style';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';

/** Button label logic matches the web `CourseCard`. */
export function courseButtonLabel(progress: number | null, hasJwt: boolean): string {
	if (progress === 100) return 'Bitti';
	if (progress && progress > 0) return 'Devam et';
	if (hasJwt && progress === null) return 'Dersleri aç';
	return 'Derslere başla';
}

/** A card-sized version of an uploaded image: the medium/small format when there is one. */
function coverUrl(image?: ApiImage | null): string | null {
	if (!image) return null;
	const formats = image.formats as Record<string, { url?: string } | undefined> | null;
	return mediaUrl(formats?.medium?.url ?? formats?.small?.url ?? image.url);
}

/** Subject on the left, "Popüler" on the right. */
function CoverBadges({
	course,
	subjectClassName,
	subjectColor: background,
}: Readonly<{ course: ApiCourse; subjectClassName?: string; subjectColor?: string }>) {
	return (
		<>
			{course.subject?.title ? (
				<View
					className={cn('rounded-full px-3 py-1', subjectClassName)}
					style={background ? { backgroundColor: background } : undefined}
				>
					<Text className="text-xs font-semibold text-white">{course.subject.title}</Text>
				</View>
			) : (
				<View />
			)}
			{course.isPopular ? (
				<View className="rounded-full bg-accent px-3 py-1">
					<Text className="text-xs font-semibold text-accent-foreground">Popüler</Text>
				</View>
			) : null}
		</>
	);
}

/** "9–12. sınıf" for a course of several grades, else null. */
function gradeRange(grades: number[]): string | null {
	return grades.length > 1 ? `${grades[0]}–${grades[grades.length - 1]}. sınıf` : null;
}

/** The uploaded cover with its badges. */
function PhotoCover({ course, uri }: Readonly<{ course: ApiCourse; uri: string }>) {
	const grades = courseGradeNumbers(course);
	const grade = grades[0];
	return (
		<View className="aspect-video w-full bg-secondary">
			<Image source={{ uri }} accessibilityIgnoresInvertColors className="size-full" />
			<View className="absolute inset-x-3 top-3 flex-row items-center justify-between gap-2">
				<CoverBadges course={course} subjectColor={subjectColor(course.subject)} />
			</View>
			{grade ? (
				<View className="absolute bottom-3 left-3 rounded-full bg-card/95 px-3 py-1">
					<Text className="text-xs font-bold text-card-foreground">
						{gradeRange(grades) ?? `${grade}. sınıf`} · {schoolLevel(grade)}
					</Text>
				</View>
			) : null}
		</View>
	);
}

/** The cover drawn for a course without an image: its grade, large, on the subject's color. */
function DrawnCover({ course }: Readonly<{ course: ApiCourse }>) {
	const grades = courseGradeNumbers(course);
	const grade = grades[0];
	const mark = String(grade ?? course.subject?.title.charAt(0) ?? course.title.charAt(0));
	return (
		<View
			className="h-40 justify-between overflow-hidden p-5"
			style={{ backgroundColor: subjectColor(course.subject) }}
		>
			<Text
				aria-hidden
				className="absolute -right-2 -bottom-16 font-display-bold text-[180px] leading-[200px] text-white opacity-15"
			>
				{mark}
			</Text>
			<View className="flex-row items-center justify-between gap-2">
				<CoverBadges course={course} subjectClassName="bg-white/20" />
			</View>
			<View className="flex-row items-baseline gap-2">
				<Text className="font-display-bold text-[44px] leading-[48px] text-white">{mark}</Text>
				{grade ? (
					<Text className="text-sm font-semibold text-white">
						{gradeRange(grades) ?? 'Sınıf'} · {schoolLevel(grade)}
					</Text>
				) : null}
			</View>
		</View>
	);
}

function CourseProgressBar({ title, progress }: Readonly<{ title: string; progress: number }>) {
	return (
		<View className="gap-2">
			<View className="flex-row items-center justify-between">
				<Text className="text-xs font-semibold text-foreground">
					{progress === 100 ? 'Tamamlandı' : 'Devam ediyorsun'}
				</Text>
				<Text className="text-xs font-semibold text-foreground">%{progress}</Text>
			</View>
			<AnimatedProgress
				progress={progress}
				tone="primary"
				accessibilityLabel={`${title} ilerlemesi`}
			/>
		</View>
	);
}

/**
 * Course card, as on the web: the course's uploaded thumbnail with subject and grade
 * badges on it; a course without one gets a cover drawn in its subject's color.
 */
export function CourseCard({
	course,
	progress,
	hasJwt,
	onPress,
	className,
}: Readonly<{
	course: ApiCourse;
	/** 0-100, or null when progress hasn't loaded / the user is signed out. */
	progress?: number | null;
	hasJwt?: boolean;
	onPress?: () => void;
	className?: string;
}>) {
	const colors = useThemeColors();
	const lessonCount = course.course_lessons?.length ?? 0;
	const done = progress === 100;
	const label = courseButtonLabel(progress ?? null, !!hasJwt);

	const cover = coverUrl(course.thumbnail) ?? coverUrl(course.image);

	return (
		<Reveal>
			<Pressable
				onPress={onPress}
				accessibilityRole="button"
				accessibilityLabel={`${course.title}. ${label}`}
				className={cn(
					'overflow-hidden rounded-[22px] border border-border bg-card active:opacity-90',
					className,
				)}
				style={SHADOW_FLOAT}
			>
				{cover ? <PhotoCover course={course} uri={cover} /> : <DrawnCover course={course} />}

				<View className="gap-3 p-5">
					<Text
						className="font-display text-[17px] leading-snug tracking-tight text-card-foreground"
						numberOfLines={2}
					>
						{course.title}
					</Text>
					{course.description ? (
						<Text className="text-sm leading-relaxed text-muted-foreground" numberOfLines={2}>
							{course.description}
						</Text>
					) : null}

					<View className="flex-row items-center gap-4">
						<View className="flex-row items-center gap-1.5">
							<BookOpen size={15} color={colors.mutedForeground} />
							<Text className="text-sm text-muted-foreground">{lessonCount} ders</Text>
						</View>
						<View className="flex-row items-center gap-1.5">
							<Clock size={15} color={colors.mutedForeground} />
							<Text className="text-sm text-muted-foreground">
								{course.duration ? `${course.duration} dk` : 'Kendi hızında'}
							</Text>
						</View>
					</View>

					{progress ? <CourseProgressBar title={course.title} progress={progress} /> : null}

					<View
						className={cn(
							'mt-1 flex-row items-center justify-center gap-2 rounded-xl py-3',
							done ? 'bg-secondary' : 'bg-primary',
						)}
					>
						{done ? (
							<CheckCircle2 size={16} color={colors.secondaryForeground} />
						) : (
							<Play size={15} color={colors.primaryForeground} />
						)}
						<Text
							className={cn(
								'text-sm font-semibold',
								done ? 'text-secondary-foreground' : 'text-primary-foreground',
							)}
						>
							{label}
						</Text>
					</View>
				</View>
			</Pressable>
		</Reveal>
	);
}
