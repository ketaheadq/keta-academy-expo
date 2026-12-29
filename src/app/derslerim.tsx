import { Stack, useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { MyExamResults } from '@/components/features/deneme/my-exam-results';
import { ProfileSummary } from '@/components/features/onboarding/grade-shortcuts';
import { Puanlarim } from '@/components/features/puan/puanlarim';
import { CourseCard } from '@/components/shared/course-card';
import { Reveal } from '@/components/shared/motion';
import { EmptyState, ErrorState, LoadingState, SectionHeading } from '@/components/shared/states';
import { useAsync } from '@/hooks/use-async';
import {
	type ApiCourse,
	getCourseProgress,
	getCoursesByDocumentIds,
	getMyCourses,
} from '@/lib/api';
import { withAppReturn } from '@/lib/routes';
import { useJWT } from '@/stores/auth-store';

export default function DerslerimScreen() {
	const router = useRouter();
	const jwt = useJWT();

	const { data, loading, error, reload } = useAsync(async () => {
		if (!jwt) return { courses: [] as ApiCourse[], progress: new Map<string, number>() };
		const mine = await getMyCourses(jwt);
		const courses = await getCoursesByDocumentIds(mine.map((item) => item.documentId));
		const progress = new Map<string, number>();
		await Promise.all(
			courses.map(async (course) => {
				try {
					const courseProgress = await getCourseProgress(course.documentId, jwt);
					const ratio =
						courseProgress.totalLessons > 0
							? (courseProgress.completedLessons / courseProgress.totalLessons) * 100
							: 0;
					const done = courseProgress.status === 'completed' || ratio >= 100;
					progress.set(
						course.documentId,
						done ? 100 : Math.min(99, Math.max(0, Math.round(ratio))),
					);
				} catch {
					// One course's progress failing shouldn't blank the whole list.
					progress.set(course.documentId, 0);
				}
			}),
		);
		return { courses, progress };
	}, [jwt]);

	return (
		<>
			<Stack.Screen options={{ title: 'Derslerim' }} />
			{jwt ? null : (
				<View className="flex-1 justify-center">
					<EmptyState
						title="Derslerini görmek için giriş yapmalısın."
						actionLabel="Giriş Yap"
						onAction={() => router.push(withAppReturn('/giris', '/derslerim'))}
					/>
				</View>
			)}
			{jwt && loading ? <LoadingState label="Derslerin yükleniyor..." /> : null}
			{jwt && !loading && error ? (
				<ErrorState message="Veriler yüklenirken bir hata oluştu" onRetry={reload} />
			) : null}
			{jwt && !loading && !error ? (
				<ScrollView className="flex-1">
					<View className="gap-4 p-4">
						<Reveal delay={20}>
							<ProfileSummary />
						</Reveal>
						<Puanlarim />
						<SectionHeading
							title="Devam ettiğin dersler"
							description="Başladığın derslerin ve ilerleme durumun"
						/>

						{data && data.courses.length > 0 ? (
							data.courses.map((course) => (
								<CourseCard
									key={course.documentId}
									course={course}
									progress={data.progress.get(course.documentId) ?? null}
									hasJwt
									onPress={() => router.push(`/courses/${course.slug}`)}
								/>
							))
						) : (
							<EmptyState
								title="İlk adımı atmaya hazırsın."
								description="Bir ders seç; ilerlemen burada görünür."
								actionLabel="Dersleri Keşfet"
								onAction={() => router.push('/courses')}
							/>
						)}
						<MyExamResults jwt={jwt} />
					</View>
				</ScrollView>
			) : null}
		</>
	);
}
