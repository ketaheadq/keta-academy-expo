import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { LessonHit } from '@/lib/api';
import { subjectColor } from '@/lib/subject-style';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';

/** Rows shown before "Tümünü göster": the courses found are listed under these. */
const FIRST_ROWS = 6;

/** Search results among lessons: each row opens that lesson inside its course. */
export function LessonResults({ lessons }: Readonly<{ lessons: LessonHit[] }>) {
	const [all, setAll] = useState(false);
	const shown = all ? lessons : lessons.slice(0, FIRST_ROWS);
	return (
		<View testID="lesson-results" className="mt-1 mb-3 gap-3">
			<Text
				accessibilityRole="header"
				className="font-display text-xl tracking-tight text-foreground"
			>
				Konu anlatımları
			</Text>
			<View className="overflow-hidden rounded-2xl border border-border bg-card">
				{shown.map((hit, index) => (
					<LessonRow key={hit.key} hit={hit} first={index === 0} />
				))}
			</View>
			{lessons.length > shown.length ? (
				<Pressable
					testID="lesson-results-all"
					onPress={() => setAll(true)}
					accessibilityRole="button"
					className="min-h-11 items-center justify-center rounded-full border border-input bg-card px-4 active:bg-muted"
				>
					<Text className="text-sm font-semibold text-foreground">
						{lessons.length} konunun tümünü göster
					</Text>
				</Pressable>
			) : null}
		</View>
	);
}

function LessonRow({ hit, first }: Readonly<{ hit: LessonHit; first: boolean }>) {
	const router = useRouter();
	const colors = useThemeColors();
	const [grade] = hit.grades;
	return (
		<Pressable
			testID="lesson-result"
			onPress={() =>
				router.push({
					pathname: '/courses/[slug]',
					params: { slug: hit.courseSlug, ders_ismi: hit.lessonSlug },
				})
			}
			accessibilityRole="link"
			accessibilityLabel={`${hit.lessonTitle}, ${hit.courseTitle}`}
			className={cn(
				'flex-row items-center gap-3 px-4 py-3 active:bg-muted',
				first || 'border-t border-border',
			)}
		>
			<View
				className="size-11 items-center justify-center rounded-xl"
				style={{ backgroundColor: subjectColor(hit.subject) }}
			>
				<Text className="font-display-bold text-lg leading-5 text-white">
					{grade ?? hit.subject?.title.charAt(0) ?? '•'}
				</Text>
				{grade ? <Text className="text-[10px] font-semibold text-white">sınıf</Text> : null}
			</View>
			<View className="flex-1">
				<Text className="font-semibold text-foreground">{hit.lessonTitle}</Text>
				<Text className="mt-0.5 text-sm text-muted-foreground" numberOfLines={1}>
					{hit.courseTitle}
				</Text>
			</View>
			<ChevronRight size={18} color={colors.mutedForeground} />
		</Pressable>
	);
}
