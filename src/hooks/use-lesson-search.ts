import { useEffect, useState } from 'react';
import { useAsync } from '@/hooks/use-async';
import { type LessonHit, searchLessons } from '@/lib/api';

const TYPING_PAUSE_MS = 300;
const NONE: LessonHit[] = [];

/**
 * Lessons of every course whose title matches the text, asked once the student stops typing. A
 * failed search finds nothing: the course list next to it still works. `searching` lasts until
 * the lessons shown belong to the text as it is now.
 */
export function useLessonSearch(query: string): { lessons: LessonHit[]; searching: boolean } {
	const text = query.trim();
	const [asked, setAsked] = useState(text);
	useEffect(() => {
		const timer = setTimeout(() => setAsked(text), TYPING_PAUSE_MS);
		return () => clearTimeout(timer);
	}, [text]);

	const { data } = useAsync(
		async () => ({ text: asked, lessons: await searchLessons(asked).catch(() => NONE) }),
		[asked],
	);
	const searching = data?.text !== text;
	// While the next answer is on its way the last one stays, so the list doesn't jump per letter.
	return { lessons: text ? (data?.lessons ?? NONE) : NONE, searching };
}
