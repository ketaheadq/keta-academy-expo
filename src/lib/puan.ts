import { API_URL } from '@/lib/api';

/**
 * Members' points: the values, the weekly goal and the calls to /api/puan. Mirrors
 * frontend/src/lib/puan.ts; the server does the counting. Watching a video never earns points:
 * YouTube forbids rewarding views.
 */
export const PUAN = {
	/** Per right answer, on the first attempt at a quiz only. */
	quizDogru: 10,
	/** Once per quiz: a later attempt with every answer right. */
	quizDuzeltme: 5,
	/** Once per exam. */
	deneme: 100,
	/** The surprise question at the end of a blog post. */
	blog: 10,
	/** To both sides, once the invited friend finishes a first quiz or exam. */
	davet: 50,
} as const;

/** The share of an exam's questions that must be answered for it to count. */
const DENEME_CEVAP_ORANI = 0.8;
/** Days with a quiz or an exam that complete a week. */
export const HAFTALIK_HEDEF = 3;
export const AYLIK_DAVET_SINIRI = 5;

export type PuanTuru = 'quiz' | 'quiz-duzeltme' | 'deneme' | 'blog' | 'davet' | 'davetli';

export const PUAN_ADI: Record<PuanTuru, string> = {
	quiz: 'Quiz',
	'quiz-duzeltme': 'Quizde yanlışını düzelttin',
	deneme: 'Deneme',
	blog: 'Blog sürprizi',
	davet: 'Davet ettiğin arkadaşın başladı',
	davetli: 'Davetle geldin',
};

/** Whether enough of an exam was answered for it to earn points and count for the week. */
export const denemeSayilir = (cevaplanan: number, soruSayisi: number) =>
	soruSayisi > 0 && cevaplanan / soruSayisi >= DENEME_CEVAP_ORANI;

/** GET /api/puan. */
export type PuanOzeti = {
	/** This week, Monday first: whether each day has a quiz or an exam. */
	gunler: boolean[];
	/** Today's place in `gunler`. */
	bugun: number;
	/** Weeks in a row that reached the goal. */
	seri: number;
	toplam: number;
	son: { tur: PuanTuru; puan: number; tarih: string }[];
	davet: { kod: string; katilan: number; buAy: number };
};

/** GET /api/blog-sorusu/<post>: what the end of the post shows. */
export type BlogSorusu =
	| { durum: 'misafir' }
	| { durum: 'sinir' }
	| { durum: 'cevaplandi'; puan: number }
	| { durum: 'acik'; soru: string; secenekler: { id: number; metin: string }[] };

/** POST /api/blog-sorusu/<post>. */
export type BlogCevabi = {
	dogru: boolean;
	dogruSecenek: number;
	aciklama: string;
	puan: number;
};

async function call<T>(path: string, jwt: string | null, init?: RequestInit): Promise<T> {
	const response = await fetch(`${API_URL}/api/${path}`, {
		...init,
		headers: {
			'Content-Type': 'application/json',
			...(jwt ? { Authorization: `Bearer ${jwt}` } : {}),
		},
	});
	if (!response.ok) throw new Error(`${path}: ${response.status}`);
	return (await response.json()).data;
}

export const getPuan = (jwt: string) => call<PuanOzeti>('puan', jwt);

/** null when the post has no question. */
export const getBlogSorusu = (documentId: string, jwt: string | null) =>
	call<BlogSorusu | null>(`blog-sorusu/${encodeURIComponent(documentId)}`, jwt);

export const answerBlogSorusu = (documentId: string, secenek: number, jwt: string) =>
	call<BlogCevabi>(`blog-sorusu/${encodeURIComponent(documentId)}`, jwt, {
		method: 'POST',
		body: JSON.stringify({ secenek }),
	});
