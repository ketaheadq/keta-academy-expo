/**
 * Course covers, chips and section markers are colored by subject (same table as the web
 * frontend), so a course can be recognised at a glance. Every color carries white text at
 * 4.5:1 or better.
 */
const SUBJECT_COLORS: { match: RegExp; color: string }[] = [
	{ match: /matemati|geometri/i, color: '#364FC7' },
	{ match: /fen/i, color: '#0B7285' },
	{ match: /kimya/i, color: '#C2410C' },
	{ match: /biyoloji/i, color: '#2B8A3E' },
	{ match: /fizik/i, color: '#5F3DC4' },
	{ match: /ingilizce|english|yabanc/i, color: '#A61E4D' },
	{ match: /türkçe|turkce|edebiyat/i, color: '#9C36B5' },
	{ match: /tarih|sosyal|inkılap|inkilap/i, color: '#8F5B00' },
	{ match: /coğrafya|cografya/i, color: '#1864AB' },
];

/** Used, in turn, for subjects the list above does not know yet. */
const FALLBACK_COLORS = ['#364FC7', '#0B7285', '#C2410C', '#2B8A3E', '#5F3DC4', '#A61E4D'];

export function subjectColor(subject: { title: string; slug?: string } | null | undefined): string {
	if (!subject) return '#0F172A';
	const key = `${subject.slug ?? ''} ${subject.title}`;
	const known = SUBJECT_COLORS.find((entry) => entry.match.test(key));
	if (known) return known.color;
	let hash = 0;
	for (const char of subject.title) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
	return FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
}

const GRADE_PATTERN = /(\d{1,2})\s*\.\s*s[ıi]n[ıi]f/i;

/** "8. Sınıf", "Demo 8. Sınıf (LGS)" → 8. Returns null when no grade number is written. */
export function gradeNumber(text: string | null | undefined): number | null {
	const match = text?.match(GRADE_PATTERN);
	if (!match) return null;
	const value = Number(match[1]);
	return value >= 1 && value <= 12 ? value : null;
}

/** The grades a course is for: from its grade relations, else from its title. */
export function courseGradeNumbers(course: {
	title: string;
	grades?: { title: string }[] | null;
}): number[] {
	const fromGrades = (course.grades ?? [])
		.map((grade) => gradeNumber(grade.title))
		.filter((value): value is number => value !== null);
	if (fromGrades.length) return [...new Set(fromGrades)].sort((a, b) => a - b);
	const fromTitle = gradeNumber(course.title);
	return fromTitle === null ? [] : [fromTitle];
}

export function schoolLevel(grade: number): string {
	return grade <= 8 ? 'Ortaokul' : 'Lise';
}
