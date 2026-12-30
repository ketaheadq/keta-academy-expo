import { type ApiCourse, getPublishedCourses, getYaziliTopics } from '@/lib/api';
import { type DenemeSummary, getDenemeler } from '@/lib/deneme';

/**
 * School written exams ("yazılı") as landing pages: /yazili-sorulari/<sınıf>/<ders>/<dönem-yazılı>.
 *
 * Parents and students search for "9. sınıf matematik 1. dönem 2. yazılı soruları". The exams
 * are already named that way ("9. Sınıf Matematik – 1. Dönem 2. Yazılı Seviye Tespit Sınavı"),
 * so the grade, subject, term and exam number are read from each exam's title and slug; no
 * extra field has to be filled in. Mirrors frontend/src/lib/yazili.ts and yazili-server.ts; the
 * catalog is grouped here, from the public exam list; the questions per topic come from the API.
 * An exam whose title names no term and exam number (an LGS style exam, say) simply has no yazılı
 * page.
 */

export const YAZILI_BASE_PATH = '/yazili-sorulari';

export type Yazili = {
	/** 5–12. */
	sinif: number;
	/** "Matematik", "Fen Bilimleri". */
	ders: string;
	/** "matematik", "fen-bilimleri". */
	dersSlug: string;
	donem: 1 | 2;
	yazili: 1 | 2;
};

const TURKISH_ASCII: Record<string, string> = {
	ç: 'c',
	ğ: 'g',
	ı: 'i',
	i̇: 'i',
	ö: 'o',
	ş: 's',
	ü: 'u',
};

/** "Fen Bilimleri" → "fen-bilimleri". */
export function trSlug(text: string): string {
	return text
		.toLocaleLowerCase('tr')
		.replace(/i̇|[çğıöşü]/g, (char) => TURKISH_ASCII[char] ?? char)
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

// One character class per gap (dots, spaces, dashes), so the engine never has to backtrack.
const TERM_IN_TITLE = /([12])[.\s]*d[öo]nem[^a-z0-9]+([12])[.\s]*yaz[ıi]l[ıi]/i;
const TERM_IN_SLUG = /(?:^|-)([12])-donem-([12])-yazili(?:-|$)/;
const GRADE_IN_TEXT = /(?:^|\D)(1[0-2]|[5-9])[.\s-]*s[ıi]n[ıi]f/i;
/** The subject in a slug such as "9-sinif-fen-bilimleri-1-donem-2-yazili-…". */
const SUBJECT_IN_SLUG = /(?:^|-)(?:1[0-2]|[5-9])-sinif-(.+?)-[12]-donem-[12]-yazili/;

function titleCase(slug: string) {
	return slug
		.split('-')
		.map((word) => word.charAt(0).toLocaleUpperCase('tr') + word.slice(1))
		.join(' ');
}

/** The yazılı an exam prepares for, or null when its title and slug name none. */
export function parseYazili(
	deneme: Pick<DenemeSummary, 'baslik' | 'slug' | 'sinif' | 'ders'>,
): Yazili | null {
	const term = TERM_IN_TITLE.exec(deneme.baslik) ?? TERM_IN_SLUG.exec(deneme.slug);
	if (!term) return null;

	const grade =
		/\d+/.exec(deneme.sinif?.title ?? '')?.[0] ??
		GRADE_IN_TEXT.exec(deneme.baslik)?.[1] ??
		GRADE_IN_TEXT.exec(deneme.slug)?.[1];
	const sinif = Number(grade);
	if (!Number.isInteger(sinif) || sinif < 5 || sinif > 12) return null;

	const slugSubject = SUBJECT_IN_SLUG.exec(deneme.slug)?.[1];
	const ders = deneme.ders?.title?.trim() || (slugSubject ? titleCase(slugSubject) : '');
	if (!ders) return null;

	return {
		sinif,
		ders,
		dersSlug: trSlug(ders),
		donem: Number(term[1]) as 1 | 2,
		yazili: Number(term[2]) as 1 | 2,
	};
}

/** "9-sinif" ↔ 9. */
export const sinifSegment = (sinif: number) => `${sinif}-sinif`;
export function parseSinifSegment(segment: string): number | null {
	const match = /^(1[0-2]|[5-9])-sinif$/.exec(segment);
	return match ? Number(match[1]) : null;
}

/** "1-donem-2-yazili" ↔ { donem: 1, yazili: 2 }. */
export const yaziliSegment = (y: Pick<Yazili, 'donem' | 'yazili'>) =>
	`${y.donem}-donem-${y.yazili}-yazili`;
export function parseYaziliSegment(segment: string): Pick<Yazili, 'donem' | 'yazili'> | null {
	const match = /^([12])-donem-([12])-yazili$/.exec(segment);
	return match ? { donem: Number(match[1]) as 1 | 2, yazili: Number(match[2]) as 1 | 2 } : null;
}

export const sinifPath = (sinif: number) => `${YAZILI_BASE_PATH}/${sinifSegment(sinif)}`;
export const dersPath = (y: Pick<Yazili, 'sinif' | 'dersSlug'>) =>
	`${sinifPath(y.sinif)}/${y.dersSlug}`;
export const yaziliPath = (y: Omit<Yazili, 'ders'>) => `${dersPath(y)}/${yaziliSegment(y)}`;

/** "9. Sınıf" */
export const sinifLabel = (sinif: number) => `${sinif}. Sınıf`;
/** "1. Dönem 2. Yazılı" */
export const yaziliLabel = (y: Pick<Yazili, 'donem' | 'yazili'>) =>
	`${y.donem}. Dönem ${y.yazili}. Yazılı`;
/** "9. Sınıf Matematik 1. Dönem 2. Yazılı" */
export const yaziliFullLabel = (y: Yazili) => `${sinifLabel(y.sinif)} ${y.ders} ${yaziliLabel(y)}`;

/**
 * The school year a date falls in, as written on exam papers: "2026-2027". A new year starts in
 * September; until then the exams belong to the year that began the September before.
 */
export function schoolYear(date = new Date()): string {
	const year = date.getFullYear();
	const start = date.getMonth() >= 8 ? year : year - 1;
	return `${start}-${start + 1}`;
}

/** Roughly when each yazılı is held; for copy only, schools set their own dates. */
export const YAZILI_DONEMI: Record<string, string> = {
	'1-1': 'kasım başı',
	'1-2': 'aralık sonu – ocak başı',
	'2-1': 'mart sonu – nisan başı',
	'2-2': 'mayıs sonu – haziran başı',
};
export const yaziliDonemi = (y: Pick<Yazili, 'donem' | 'yazili'>) =>
	YAZILI_DONEMI[`${y.donem}-${y.yazili}`];

/** The yazılı students are preparing for on a date: the next one the schools will hold. */
export function siradakiYazili(date = new Date()): Pick<Yazili, 'donem' | 'yazili'> {
	const day = (date.getMonth() + 1) * 100 + date.getDate();
	if (day >= 901 && day <= 1115) return { donem: 1, yazili: 1 };
	if (day > 1115 || day <= 115) return { donem: 1, yazili: 2 };
	if (day <= 415) return { donem: 2, yazili: 1 };
	return { donem: 2, yazili: 2 };
}

/** Sort key: grade, subject, term, exam. */
export function compareYazili(a: Yazili, b: Yazili) {
	return (
		a.sinif - b.sinif ||
		a.ders.localeCompare(b.ders, 'tr') ||
		a.donem - b.donem ||
		a.yazili - b.yazili
	);
}

/** One yazılı page: the exams that prepare for it and the topics they cover. */
export type YaziliGroup = Yazili & {
	denemeler: DenemeSummary[];
	/** Every topic the exams cover, in order of first appearance, without repeats. */
	konular: { ad: string; slug: string }[];
};

const groupKey = (y: Omit<Yazili, 'ders'>) => `${y.sinif}/${y.dersSlug}/${y.donem}/${y.yazili}`;

/** Every yazılı that has at least one published exam, by grade, subject, term and exam. */
export async function getYaziliCatalog(): Promise<YaziliGroup[]> {
	const groups = new Map<string, YaziliGroup>();
	for (const deneme of await getDenemeler()) {
		const yazili = parseYazili(deneme);
		if (!yazili) continue;
		const key = groupKey(yazili);
		const group = groups.get(key) ?? { ...yazili, denemeler: [], konular: [] };
		group.denemeler.push(deneme);
		for (const konu of deneme.konular) {
			if (!group.konular.some((known) => known.slug === konu.slug)) group.konular.push(konu);
		}
		groups.set(key, group);
	}
	return [...groups.values()].sort(compareYazili);
}

export const sameYazili = (a: Omit<Yazili, 'ders'>, b: Omit<Yazili, 'ders'>) =>
	groupKey(a) === groupKey(b);

/** The topics of a yazılı by question count. Empty when they can't be read: the page still works. */
export const yaziliKonulari = (y: Omit<Yazili, 'ders'>) =>
	getYaziliTopics(sinifSegment(y.sinif), y.dersSlug, yaziliSegment(y)).catch(() => []);

const gradeOf = (title: string | null | undefined) => Number(/\d+/.exec(title ?? '')?.[0]);

/** The course that teaches a grade's subject, or null when there is none or it can't be read. */
export async function findCourse(sinif: number, dersSlug: string): Promise<ApiCourse | null> {
	const courses = await getPublishedCourses().catch(() => []);
	return (
		courses.find(
			(course) =>
				trSlug(course.subject?.title ?? '') === dersSlug &&
				(course.grades ?? []).some((grade) => gradeOf(grade.title) === sinif),
		) ?? null
	);
}

/** The yazılı pages of a course's grade and subject, for the course page. */
export async function yaziliForCourse(
	course: Pick<ApiCourse, 'subject' | 'grades'>,
): Promise<YaziliGroup[]> {
	if (!course.subject?.title) return [];
	const dersSlug = trSlug(course.subject.title);
	const grades = new Set((course.grades ?? []).map((grade) => gradeOf(grade.title)));
	const catalog = await getYaziliCatalog().catch(() => []);
	return catalog.filter((group) => group.dersSlug === dersSlug && grades.has(group.sinif));
}
