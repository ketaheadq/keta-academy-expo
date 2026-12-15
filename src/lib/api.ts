import { cachedRequest } from '@/lib/request-cache';

export interface ApiRichTextBlock {
	type: string;
	children: ApiRichTextNode[];
}

export interface ApiRichTextNode {
	type: string;
	text?: string;
	bold?: boolean;
	italic?: boolean;
	underline?: boolean;
	strikethrough?: boolean;
	code?: boolean;
	children?: ApiRichTextNode[];
	url?: string;
	level?: number;
}

/** Generic rich-text block as returned by the API. */
export interface ApiBlock {
	type: string;
	children: { text: string; type?: string; [key: string]: any }[];
	[key: string]: any;
}

export interface ApiImage {
	id: number;
	documentId: string;
	name: string;
	alternativeText: string | null;
	caption: string | null;
	width: number;
	height: number;
	formats: Record<string, unknown> | null;
	hash: string;
	ext: string;
	mime: string;
	size: number;
	url: string;
	previewUrl: string | null;
	provider: string;
	provider_metadata?: {
		public_id: string;
		resource_type: string;
	} | null;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
}

export interface ApiSEO {
	id: number;
	metaTitle: string;
	metaDescription: string;
	keywords?: string;
	metaRobots?: string;
	metaImage?: ApiImage;
}

export interface ApiPageSEO {
	id: number;
	metaTitle: string;
	metaDescription: string;
	keywords?: string;
	canonicalURL?: string;
	preventIndexing?: boolean;
	metaImage?: ApiImage;
	structuredData?: Record<string, unknown> | null;
}

export interface ApiPage {
	id: number;
	documentId: string;
	title: string;
	slug: string;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	pageType:
		| 'Üniversite Taban Puanları'
		| 'Bölüm Taban Puanları'
		| 'Videolar'
		| 'Bloglar'
		| 'Hesaplama Araçları';
	page_category?: ApiPageCategory;
	admission_scores?: ApiAdmissionScore[];
	videos?: ApiVideo[];
	blogs?: ApiBlog[];
	SEO?: ApiPageSEO;
}

export interface ApiPageCategory {
	id: number;
	documentId: string;
	slug: string;
	title: string;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	pages: ApiPage[];
}

export interface ApiVideo {
	id: number;
	documentId: string;
	title: string;
	slug: string;
	href: string;
	related_datas?: ApiVideo[];
	page?: ApiPage;
	isPopular: boolean;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	SEO?: ApiSEO;
}

export interface ApiBlog {
	id: number;
	documentId: string;
	title: string;
	slug: string;
	content: ApiBlock[];
	image?: ApiImage;
	category?: string;
	related_datas?: ApiBlog[];
	page?: ApiPage;
	isPopular: boolean;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	SEO?: ApiSEO;
}

export interface ApiUniversity {
	id: number;
	documentId: string;
	title: string;
	description?: string;
	content?: ApiBlock[];
	slug: string;
	ranking?: number;
	seoTitle?: string;
	seoDescription?: string;
	admission_score?: ApiAdmissionScore;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
}

export interface ApiDepartment {
	id: number;
	documentId: string;
	/** The API really spells this "titile". */
	titile: string;
	content?: ApiBlock[];
	admission_score?: ApiAdmissionScore;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
}

export interface ApiAdmissionScore {
	id: number;
	documentId: string;
	title: string;
	slug: string;
	content: ApiBlock[];
	tableData: string;
	related_datas?: ApiAdmissionScore[];
	page?: ApiPage;
	isPopular: boolean;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	university: ApiUniversity;
	department: ApiDepartment;
	SEO?: ApiSEO;
}

export interface ApiSubject {
	id: number;
	documentId: string;
	title: string;
	slug: string;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	description: string;
	icon?: { id: number; name: string };
	SEO?: ApiSEO | null;
}

export interface ApiGrade {
	id: number;
	documentId: string;
	title: string;
	slug: string;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	order: number;
}

export interface ApiAnswerOption {
	id: number;
	documentId: string;
	text: string;
	order?: number;
}

export type QuestionType = 'multipleChoice' | 'trueFalse';

export interface ApiQuestion {
	id: number;
	documentId: string;
	text: ApiBlock[];
	type: QuestionType;
	order?: number;
	options: ApiAnswerOption[];
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
}

export interface ApiQuizProgress {
	id: number;
	documentId: string;
	score?: number;
	completed: boolean;
	startedAt?: string;
	completedAt?: string;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
}

export interface ApiQuiz {
	id: number;
	documentId: string;
	title: string;
	description?: string;
	/** Minutes. */
	timeLimit?: number;
	/** 0-100. */
	passingScore?: number;
	maxAttempts?: number;
	shuffleQuestions?: boolean;
	showCorrectAnswers?: boolean;
	questions: ApiQuestion[];
	lessons?: ApiLesson[];
	quiz_progresses?: ApiQuizProgress[];
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	slug: string;
	thumbnail?: ApiImage;
	subject?: ApiSubject;
	grades?: ApiGrade[];
}

export interface ApiLesson {
	id: number;
	documentId: string;
	title: string;
	description: string;
	videoURL?: string | null;
	content?: ApiBlock[];
	attachments?: { id: number; url: string; name: string }[];
	quiz?: ApiQuiz | null;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	slug: string;
	SEO?: ApiSEO | null;
}

export interface ApiCourse {
	id: number;
	documentId: string;
	title: string;
	description: string;
	duration: number;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	slug: string;
	thumbnail: ApiImage;
	image?: ApiImage | null;
	subject: ApiSubject;
	icon?: { id: number; name: string };
	grades: ApiGrade[];
	isPopular: boolean | null;
	course_lessons: ApiCourseLesson[];
	SEO?: ApiSEO | null;
}

export interface ApiCourseLesson {
	id: number;
	documentId: string;
	order: number;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	lesson: ApiLesson;
	course: ApiCourse | number;
}

export interface ApiPrivacyPolicy {
	id: number;
	documentId: string;
	text: ApiBlock[];
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
}

export interface ApiTermsOfService {
	id: number;
	documentId: string;
	text: ApiBlock[];
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
}

export interface ApiContactPage {
	id: number;
	documentId: string;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	phone: string;
	email: string;
	address: string;
}

export interface ApiTutoringProfile {
	id: number;
	documentId: string;
	name: string;
	/** URL slug for /ozel-ders/[slug]; falls back to documentId when empty. */
	slug?: string | null;
	title: string;
	/** Used for the WhatsApp and call buttons; falls back to the contact page phone. */
	phone?: string | null;
	content: ApiBlock[];
	/** The API really spells this "experties". */
	experties: string;
	price: number;
	successRate?: number | null;
	studentCount: number;
	/** The API really spells this "exprienceYears". */
	exprienceYears: number;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	subjects: ApiSubject[];
	profilePicture: ApiImage;
	SEO?: ApiSEO | null;
}

export type CourseStatus = 'not_started' | 'in_progress' | 'completed';
export type QuizStatus = 'not_started' | 'in_progress' | 'completed';

export interface ApiLessonProgress {
	documentId: string;
	isCompleted: boolean;
}

export interface QuizResult {
	totalQuestions: number;
	correctAnswers: number;
	totalPoints: number;
	earnedPoints: number;
	percentage: number;
	passed: boolean;
	attempts: {
		questionId: number;
		selectedAnswer: string;
		correctAnswer: string;
		isCorrect: boolean;
		explanation: ApiBlock[];
	}[];
}

export type MyCourse = { documentId: string; status: CourseStatus };

export type TutorRatingSummary = {
	count: number;
	average: number;
	/** Average rating as a percentage of 5 stars; null when there are no reviews. */
	satisfaction: number | null;
};
export type TutorReview = { rating: number; comment: string; author: string; updatedAt: string };
export type MyTutorReview = { rating: number; comment: string };

/** The member has no paid lesson with this tutor on record, or the lesson code was refused. */
export class LessonCodeError extends Error {}

export const EMPTY_RATING: TutorRatingSummary = { count: 0, average: 0, satisfaction: null };

/**
 * The site's address. It is also the API's: the website (../frontend, Next.js) serves both.
 * See "Backend" in the README.
 */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'https://ketalearn.cloud').replace(
	/\/$/,
	'',
);

let authExpiredHandler: (() => void) | null = null;

export function setAuthExpiredHandler(handler: (() => void) | null) {
	authExpiredHandler = handler;
}

function handleAuthExpired() {
	authExpiredHandler?.();
}

/** Media is on Cloudinary (full URLs); a local backend stores it under a relative `/uploads/...`. */
export function mediaUrl(url?: string | null): string | null {
	if (!url) return null;
	if (/^https?:\/\//.test(url)) return url;
	return `${API_URL}${url}`;
}

/** Public content: GET /api/mobile/<path>. Cached in memory; a missing document is null. */
function content<T>(path: string): Promise<T | null> {
	return cachedRequest(`content:${path}`, () => requestContent<T>(path));
}

async function requestContent<T>(path: string): Promise<T | null> {
	const response = await fetch(`${API_URL}/api/mobile/${path}`);
	if (response.status === 404) return null;
	if (!response.ok) throw new Error(`Veriler yüklenemedi (${response.status})`);
	return ((await response.json()) as { data: T }).data;
}

/**
 * For content that always exists: a 404 is a wrong address or an old backend, not an empty list.
 * It fails inside the cached request, so it isn't remembered and "Tekrar Dene" asks again.
 */
function requiredContent<T>(path: string): Promise<T> {
	return cachedRequest(`content:${path}`, async () => {
		const data = await requestContent<T>(path);
		if (data === null) throw new Error('Veriler yüklenemedi (404)');
		return data;
	});
}

const segment = encodeURIComponent;

export function getPageCategories() {
	return requiredContent<ApiPageCategory[]>('page-categories');
}

export function getPageBySlug(slug: string) {
	return content<ApiPage>(`pages/${segment(slug)}`);
}

export function getCourse(slug: string) {
	return content<ApiCourse>(`courses/${segment(slug)}`);
}

/** The course's published lessons in order, each with its quiz (without the answer key). */
export async function getCourseLessons(courseSlug: string): Promise<ApiCourseLesson[]> {
	const links = await requiredContent<ApiCourseLesson[]>(`courses/${segment(courseSlug)}/lessons`);
	// Copied: the cached array is shared between callers.
	return [...links].sort((a, b) => a.order - b.order);
}

export function getSubjects() {
	return requiredContent<ApiSubject[]>('subjects');
}

/** Published courses with the given documentIds, in the same order as `documentIds`. */
export async function getCoursesByDocumentIds(documentIds: string[]): Promise<ApiCourse[]> {
	if (!documentIds.length) return [];
	return requiredContent<ApiCourse[]>(`courses?ids=${documentIds.map(segment).join(',')}`);
}

export function getPublishedCourses(limit?: number) {
	return requiredContent<ApiCourse[]>(limit ? `courses?limit=${limit}` : 'courses');
}

export function getCoursesBySubject(subjectSlug: string) {
	return requiredContent<ApiCourse[]>(`courses?subject=${segment(subjectSlug)}`);
}

export async function getSubjectBySlug(slug: string): Promise<ApiSubject | undefined> {
	const subjects = await getSubjects();
	return subjects.find((subject) => subject.slug === slug);
}

export function getPrivacyPolicy() {
	return requiredContent<ApiPrivacyPolicy>('privacy-policy');
}

export function getTermsAndCondition() {
	return requiredContent<ApiTermsOfService>('terms');
}

async function learningRequest<T>(path: string, token: string, options?: RequestInit): Promise<T> {
	const response = await fetch(`${API_URL}/api/learning/${path}`, {
		...options,
		headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
	});
	if (response.status === 401 || response.status === 403) handleAuthExpired();
	if (!response.ok) throw new Error(`İşlem tamamlanamadı (${response.status})`);
	return (await response.json()).data;
}

export async function getUserLessonProgress(
	documentIds: string[] | undefined,
	token: string,
): Promise<ApiLessonProgress[]> {
	const rows = await learningRequest<ApiLessonProgress[]>('lesson-progress', token);
	if (!documentIds) return rows;
	const requested = new Set(documentIds);
	return rows.filter((row) => requested.has(row.documentId));
}

/** Courses the signed-in user has started, most recent first. */
export function getMyCourses(token: string) {
	return learningRequest<MyCourse[]>('courses', token);
}

/** Marks a course as started for the signed-in user (idempotent). */
export function startCourse(documentId: string, token: string) {
	return learningRequest<MyCourse>(`courses/${encodeURIComponent(documentId)}/start`, token, {
		method: 'POST',
	});
}

export function updateLessonProgress(documentId: string, isCompleted: boolean, token: string) {
	return learningRequest<ApiLessonProgress>(
		`lesson-progress/${encodeURIComponent(documentId)}`,
		token,
		{
			method: 'PUT',
			body: JSON.stringify({ isCompleted }),
		},
	);
}

export function submitQuiz(
	documentId: string,
	answers: Record<number, number>,
	submissionId: string,
	token: string,
) {
	return learningRequest<QuizResult>(`quizzes/${encodeURIComponent(documentId)}/attempts`, token, {
		method: 'POST',
		body: JSON.stringify({ answers, submissionId }),
	});
}

export function getAdmissionScoreBySlug(slug: string) {
	return content<ApiAdmissionScore>(`admission-scores/${segment(slug)}`);
}

export function getAdmissionScoresByPage(pageSlug: string) {
	return requiredContent<ApiAdmissionScore[]>(`pages/${segment(pageSlug)}/admission-scores`);
}

export function getAdmissionScoreTableDataBySlug(slug: string) {
	return content<string>(`admission-scores/${segment(slug)}/table`);
}

export function getVideoBySlug(slug: string) {
	return content<ApiVideo>(`videos/${segment(slug)}`);
}

export function getVideosByPage(pageSlug: string) {
	return requiredContent<ApiVideo[]>(`pages/${segment(pageSlug)}/videos`);
}

/** Newest first. Lists carry only the start of each post's `content`, for the card's preview. */
export function getBlogs() {
	return requiredContent<ApiBlog[]>('blogs');
}

export function getBlogBySlug(slug: string) {
	return content<ApiBlog>(`blogs/${segment(slug)}`);
}

export function getBlogsByPage(pageSlug: string) {
	return requiredContent<ApiBlog[]>(`pages/${segment(pageSlug)}/blogs`);
}

export function getTutoringProfiles() {
	return requiredContent<ApiTutoringProfile[]>('tutors');
}

/** URL segment for a tutor's page: the slug, or the documentId when no slug is set. */
export function tutorPath(tutor: Pick<ApiTutoringProfile, 'slug' | 'documentId'>) {
	return `/ozel-ders/${encodeURIComponent(tutor.slug || tutor.documentId)}` as const;
}

/** Finds a tutor by slug, falling back to documentId (for tutors without a slug). */
export function getTutoringProfile(slugOrId: string) {
	return content<ApiTutoringProfile>(`tutors/${segment(slugOrId)}`);
}

/** Rating summary of every tutor, keyed by tutor documentId. */
export async function getTutorRatingSummaries(): Promise<Record<string, TutorRatingSummary>> {
	const response = await cachedRequest('tutor-reviews:summary', () =>
		reviewRequest<{ data: (TutorRatingSummary & { tutorDocumentId: string })[] }>('summary'),
	);
	return Object.fromEntries(
		(response.data ?? []).map(({ tutorDocumentId, ...summary }) => [tutorDocumentId, summary]),
	);
}

async function reviewRequest<T>(
	path: string,
	options: RequestInit = {},
	token?: string,
): Promise<T> {
	const response = await fetch(`${API_URL}/api/tutor-reviews/${path}`, {
		...options,
		headers: {
			'Content-Type': 'application/json',
			...(token ? { Authorization: `Bearer ${token}` } : {}),
		},
	});
	if (token && (response.status === 401 || response.status === 403)) handleAuthExpired();
	if (response.status === 422) {
		const answer = await response.json().catch(() => null);
		throw new LessonCodeError(
			answer?.error?.message || 'Değerlendirme için ders sonrasında verilen kodu yazın.',
		);
	}
	if (!response.ok) throw new Error(`Yorumlar işlenemedi (${response.status})`);
	return (await response.json()) as T;
}

export function getTutorReviews(tutorDocumentId: string) {
	return reviewRequest<{ data: TutorReview[]; meta: TutorRatingSummary }>(
		encodeURIComponent(tutorDocumentId),
	);
}

export async function getMyTutorReview(tutorDocumentId: string, token: string) {
	const response = await reviewRequest<{
		data: MyTutorReview | null;
		meta?: { hasLessonRecord: boolean };
	}>(`${encodeURIComponent(tutorDocumentId)}/mine`, {}, token);
	// A site version without lesson records sends no `meta` and asks for no code.
	return { review: response.data, hasLessonRecord: response.meta?.hasLessonRecord ?? true };
}

/** `code` is the one-time code given after a paid lesson; not needed once it has been used. */
export function saveTutorReview(
	tutorDocumentId: string,
	review: MyTutorReview & { code?: string },
	token: string,
) {
	return reviewRequest(
		encodeURIComponent(tutorDocumentId),
		{ method: 'PUT', body: JSON.stringify(review) },
		token,
	);
}

export function deleteTutorReview(tutorDocumentId: string, token: string) {
	return reviewRequest(encodeURIComponent(tutorDocumentId), { method: 'DELETE' }, token);
}

export function getContactPage() {
	return requiredContent<ApiContactPage>('contact-page');
}

export interface CourseProgress {
	status: CourseStatus;
	completedLessons: number;
	totalLessons: number;
	lastQuizPercentage: number | null;
}

export async function getCourseProgress(documentId: string, jwt: string): Promise<CourseProgress> {
	const response = await fetch(
		`${API_URL}/api/learning/course-progress/${encodeURIComponent(documentId)}`,
		{ headers: { Authorization: `Bearer ${jwt}` } },
	);
	if (response.status === 401 || response.status === 403) handleAuthExpired();
	if (!response.ok) throw new Error(`İlerleme durumu yüklenemedi (${response.status})`);
	return (await response.json()).data;
}
