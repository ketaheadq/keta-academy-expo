import type { Href } from 'expo-router';
import { Alert, Linking } from 'react-native';

export function appHref(path: string): Href {
	return path as Href;
}

export function safeAppReturnPath(value: unknown): string | null {
	if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return null;
	try {
		const parsed = new URL(value, 'https://ketaakademi.app');
		if (parsed.origin !== 'https://ketaakademi.app') return null;
		if (parsed.pathname === '/giris' || parsed.pathname === '/kayit-ol') return null;
		if (parsed.pathname.startsWith('/auth-callback/')) return null;
		return `${parsed.pathname}${parsed.search}${parsed.hash}`;
	} catch {
		return null;
	}
}

export function withAppReturn(path: string, returnTo?: string | null): Href {
	const safeReturnTo = safeAppReturnPath(returnTo);
	if (!safeReturnTo) return appHref(path);
	return appHref(
		`${path}${path.includes('?') ? '&' : '?'}returnTo=${encodeURIComponent(safeReturnTo)}`,
	);
}

/** The public website, for files that only exist there. */
export const SITE_ORIGIN = 'https://ketalearn.cloud';

/**
 * Maps a web-app path (what editors type in the admin panel into `link` fields) onto the equivalent
 * expo-router route. The course listing is a tab named `courses`, so `/dersler`
 * (`/kurslar` until December 2026, still in older links) needs rewriting;
 * so do the blog's topics and posts, which are under `/blog` on the website (`/sayfalar` before)
 * and under `/sayfalar` here, where `/blog` is a tab. Every other web path has a native screen at
 * the same path.
 */
export function toAppRoute(link?: string | null): string | null {
	if (!link) return null;
	// The website's own address, today's and the old one, is a screen of the app.
	const own = /^https?:\/\/(?:www\.)?(?:ketalearn\.cloud|ketaakademi\.app)(?=[/?#]|$)/i.exec(link);
	if (own) {
		const rest = link.slice(own[0].length).replace(/^(?!\/)/, '/');
		const [ownPath] = rest.split(/[?#]/);
		// The API and its uploads live at the same address and have no screen; neither has a file
		// other than a PDF, which is handled below.
		const noScreen =
			/^\/(?:api|uploads|admin)(?:\/|$)/i.test(ownPath) ||
			(/\.[a-z\d]{2,5}$/i.test(ownPath) && !/\.pdf$/i.test(ownPath));
		return noScreen ? link : toAppRoute(rest);
	}
	if (/^https?:\/\//.test(link)) return link;
	const suffixIndex = link.search(/[?#]/);
	const path = suffixIndex === -1 ? link : link.slice(0, suffixIndex);
	const suffix = suffixIndex === -1 ? '' : link.slice(suffixIndex);
	// Files the website serves (sample report PDF) have no screen in the app.
	if (/\.pdf$/i.test(path)) return `${SITE_ORIGIN}${link}`;
	// A grade's page, and a grade and subject's, on the website: the same list here, filtered.
	const grade = /^\/dersler\/(\d{1,2})-sinif(?:\/([^/]+))?\/?$/.exec(path);
	if (grade) return `/courses?sinif=${grade[1]}${grade[2] ? `&ders=${grade[2]}` : ''}`;
	// A lesson's own page on the website: the course's screen here, opened on that lesson.
	const lesson = /^\/dersler\/([^/]+)\/([^/]+)\/?$/.exec(path);
	if (lesson) return `/courses/${lesson[1]}?ders_ismi=${lesson[2]}`;
	const course = /^\/(?:dersler|kurslar)(\/.*)?$/.exec(path);
	if (course) return `/courses${course[1] ?? ''}${suffix}`;
	if (path.startsWith('/blog/')) return `/sayfalar/${path.slice('/blog/'.length)}${suffix}`;
	return link;
}

/**
 * Opens a URL with the system handler (browser, dialer, mail, WhatsApp). `openURL` rejects when
 * no app claims the scheme, which previously left taps looking dead, so the failure is surfaced.
 */
export function openExternalUrl(url?: string | null): void {
	if (!url) return;
	void Linking.openURL(url).catch(() => {
		Alert.alert('Bağlantı açılamadı', 'Bu bağlantıyı açabilecek bir uygulama bulunamadı.');
	});
}
