import { BookOpen, CheckCircle2, Clock, Play } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { SHADOW_FLOAT } from '@/components/shared/fx';
import { AnimatedProgress, Reveal } from '@/components/shared/motion';
import { Image } from '@/components/ui/image';
import { mediaUrl, type StrapiCourse, type StrapiImage } from '@/lib/strapi';
import { courseGradeNumbers, schoolLevel, subjectColor } from '@/lib/subject-style';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';

/** Button label logic matches the web `CourseCard`. */
export function courseButtonLabel(progress: number | null, hasJwt: boolean): string {
	if (progress === 100) return 'Bitti';
	if (progress && progress > 0) return 'Devam et';
	if (hasJwt && progress === null) return 'Kursu aç';
	return 'Kursa başla';
}

/** A card-sized version of a Strapi upload: the medium/small format when there is one. */
function coverUrl(image?: StrapiImage | null): string | null {
	if (!image) return null;
	const formats = image.formats as Record<string, { url?: string } | undefined> | null;
	return mediaUrl(formats?.medium?.url ?? formats?.small?.url ?? image.url);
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
}: {
	course: StrapiCourse;
	/** 0-100, or null when progress hasn't loaded / the user is signed out. */
	progress?: number | null;
	hasJwt?: boolean;
	onPress?: () => void;
	className?: string;
}) {
	const colors = useThemeColors();
	const lessonCount = course.course_lessons?.length ?? 0;
	const done = progress === 100;
	const label = courseButtonLabel(progress ?? null, !!hasJwt);

	const color = subjectColor(course.subject);
	const grades = courseGradeNumbers(course);
	const grade = grades[0] ?? null;
	const gradeLabel =
		grades.length > 1 ? `${grades[0]}–${grades[grades.length - 1]}. sınıf` : grade ? 'Sınıf' : null;
	const coverMark = String(grade ?? course.subject?.title.charAt(0) ?? course.title.charAt(0));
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
				{cover ? (
					<View className="aspect-video w-full bg-secondary">
						<Image source={{ uri: cover }} accessibilityIgnoresInvertColors className="size-full" />
						<View className="absolute inset-x-3 top-3 flex-row items-center justify-between gap-2">
							{course.subject?.title ? (
								<View className="rounded-full px-3 py-1" style={{ backgroundColor: color }}>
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
						</View>
						{gradeLabel ? (
							<View className="absolute bottom-3 left-3 rounded-full bg-card/95 px-3 py-1">
								<Text className="text-xs font-bold text-card-foreground">
									{grades.length > 1 ? gradeLabel : `${grade}. sınıf`}
									{grade ? ` · ${schoolLevel(grade)}` : ''}
								</Text>
							</View>
						) : null}
					</View>
				) : (
					<View
						className="h-40 justify-between overflow-hidden p-5"
						style={{ backgroundColor: color }}
					>
						<Text
							aria-hidden
							className="absolute -right-2 -bottom-16 font-display-bold text-[180px] leading-[200px] text-white opacity-15"
						>
							{coverMark}
						</Text>
						<View className="flex-row items-center justify-between gap-2">
							{course.subject?.title ? (
								<View className="rounded-full bg-white/20 px-3 py-1">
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
						</View>
						<View className="flex-row items-baseline gap-2">
							<Text className="font-display-bold text-[44px] leading-[48px] text-white">
								{coverMark}
							</Text>
							{gradeLabel ? (
								<Text className="text-sm font-semibold text-white">
									{gradeLabel}
									{grade ? ` · ${schoolLevel(grade)}` : ''}
								</Text>
							) : null}
						</View>
					</View>
				)}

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

					{progress && progress > 0 ? (
						<View className="gap-2">
							<View className="flex-row items-center justify-between">
								<Text className="text-xs font-semibold text-foreground">
									{done ? 'Tamamlandı' : 'Devam ediyorsun'}
								</Text>
								<Text className="text-xs font-semibold text-foreground">%{progress}</Text>
							</View>
							<AnimatedProgress
								progress={progress}
								tone="primary"
								accessibilityLabel={`${course.title} ilerlemesi`}
							/>
						</View>
					) : null}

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
