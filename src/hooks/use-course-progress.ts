import { useEffect, useState } from 'react';
import { type ApiCourse, type CourseProgress, getCourseProgress } from '@/lib/api';

type ProgressByCourse = Record<string, number>;

const NO_PROGRESS: ProgressByCourse = {};

/** 100 only once the course is completed; every lesson watched but not finished stays at 99. */
function coursePercent({ status, completedLessons, totalLessons }: CourseProgress): number {
	if (status === 'completed') return 100;
	if (!totalLessons) return 0;
	return Math.min(99, Math.round((completedLessons / totalLessons) * 100));
}

/**
 * The signed-in member's progress in each course (0-100, by documentId). A course whose
 * progress could not be loaded is left out.
 */
export function useCourseProgress(courses: ApiCourse[], jwt: string | null): ProgressByCourse {
	// Progress belongs to the account that loaded it; another (or no) account sees none.
	const [loaded, setLoaded] = useState<{ jwt: string; values: ProgressByCourse } | null>(null);

	useEffect(() => {
		let active = true;
		if (!jwt || !courses.length) return;
		void Promise.all(
			courses.map(async (course) => {
				try {
					const result = await getCourseProgress(course.documentId, jwt);
					return [course.documentId, coursePercent(result)] as const;
				} catch {
					return null;
				}
			}),
		).then((entries) => {
			if (!active) return;
			setLoaded({ jwt, values: Object.fromEntries(entries.filter((entry) => entry !== null)) });
		});
		return () => {
			active = false;
		};
	}, [jwt, courses]);

	return jwt && loaded?.jwt === jwt ? loaded.values : NO_PROGRESS;
}
