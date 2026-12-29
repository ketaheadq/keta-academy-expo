import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { API_URL } from '@/lib/api';
import { readDavet } from '@/lib/davet';
import { safeAppReturnPath } from '@/lib/routes';
import { secureStorage } from '@/lib/storage';

WebBrowser.maybeCompleteAuthSession();

/** What the student is preparing for. */
export type Hedef = 'okul' | 'lgs' | 'yks';

/** Null: not chosen yet. Missing: an answer from before the field existed. */
export type StudentProfile = { sinif?: number | null; hedef?: Hedef | null };

export interface ApiUser extends StudentProfile {
	id: number;
	documentId?: string;
	username: string;
	email: string;
	provider: string;
	confirmed: boolean;
	blocked: boolean;
	createdAt: string;
	updatedAt: string;
}

export interface ApiAuthResponse {
	jwt: string;
	user: ApiUser;
}

export interface AuthError {
	error: {
		status: number;
		name: string;
		message: string;
		details?: any;
	};
}

interface PendingGoogleAuth {
	redirectUri: string;
	state: string;
	returnTo?: string;
}

export type GoogleAuthCallback =
	| { jwt: string; user: ApiUser; returnTo: string | null }
	| { error: string };

const PENDING_GOOGLE_AUTH_KEY = 'keta-google-auth-state';
const GOOGLE_AUTH_SCHEME = 'ketaakademi';

function createOAuthState(): string {
	return Crypto.randomUUID();
}

export async function clearPendingGoogleAuth(): Promise<void> {
	await secureStorage.removeItem(PENDING_GOOGLE_AUTH_KEY);
}

/**
 * `onay`: the account-text version the student agreed to (`HESAP_METNI_SURUMU`). The backend stores
 * it on the account with its own timestamp.
 */
export async function signInWithGoogle(returnTo?: string | null, onay?: string) {
	const state = createOAuthState();
	const redirectUri = Linking.createURL(`/auth-callback/${state}`, {
		scheme: GOOGLE_AUTH_SCHEME,
	});
	const safeReturnTo = safeAppReturnPath(returnTo);
	await secureStorage.setItem(
		PENDING_GOOGLE_AUTH_KEY,
		JSON.stringify({
			redirectUri,
			state,
			...(safeReturnTo ? { returnTo: safeReturnTo } : {}),
		} satisfies PendingGoogleAuth),
	);

	// The invitation the visitor came with; the backend counts it for a new account only.
	const davet = await readDavet();
	const authUrl = `${API_URL}/api/auth/google?mobile=true&redirect=${encodeURIComponent(redirectUri)}${
		onay ? `&onay=${encodeURIComponent(onay)}` : ''
	}${davet ? `&davet=${davet}` : ''}`;
	try {
		return await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
	} catch (error) {
		await clearPendingGoogleAuth();
		throw error;
	}
}

function isApiUser(value: unknown): value is ApiUser {
	if (!value || typeof value !== 'object') return false;
	const user = value as Partial<ApiUser>;
	return (
		typeof user.id === 'number' &&
		typeof user.username === 'string' &&
		typeof user.email === 'string' &&
		typeof user.provider === 'string' &&
		typeof user.confirmed === 'boolean' &&
		typeof user.blocked === 'boolean' &&
		typeof user.createdAt === 'string' &&
		typeof user.updatedAt === 'string'
	);
}

export async function completeGoogleSignIn(url: string): Promise<GoogleAuthCallback | null> {
	const stored = await secureStorage.getItem(PENDING_GOOGLE_AUTH_KEY);
	if (!stored) return null;

	let pending: PendingGoogleAuth;
	try {
		pending = JSON.parse(stored) as PendingGoogleAuth;
	} catch {
		await clearPendingGoogleAuth();
		return null;
	}

	if (
		typeof pending.redirectUri !== 'string' ||
		typeof pending.state !== 'string' ||
		!pending.state ||
		url.split('?')[0] !== pending.redirectUri
	) {
		return null;
	}

	await clearPendingGoogleAuth();
	const { queryParams } = Linking.parse(url);
	if (queryParams?.success === 'false' || typeof queryParams?.error === 'string') {
		return { error: 'Google ile giriş yapılamadı. Lütfen tekrar deneyin.' };
	}

	const token = queryParams?.token ?? queryParams?.jwt;
	const serializedUser = queryParams?.user;
	if (typeof token !== 'string' || !token || typeof serializedUser !== 'string') {
		return { error: 'Google giriş yanıtı eksik veya geçersiz.' };
	}

	try {
		const user: unknown = JSON.parse(serializedUser);
		if (!isApiUser(user)) return { error: 'Google kullanıcı bilgileri geçersiz.' };
		return { jwt: token, user, returnTo: safeAppReturnPath(pending.returnTo) };
	} catch {
		return { error: 'Google kullanıcı bilgileri okunamadı.' };
	}
}

export async function getCurrentUser(jwt: string): Promise<ApiUser | null> {
	const response = await fetch(`${API_URL}/api/users/me`, {
		headers: {
			Authorization: `Bearer ${jwt}`,
			'Content-Type': 'application/json',
		},
	});

	if (response.status === 401 || response.status === 403) return null;
	if (!response.ok) {
		throw new Error('Oturum bilgisi alınamadı.');
	}
	return (await response.json()) as ApiUser;
}

export function toAppUser(apiUser: ApiUser): StudentProfile & {
	id: string;
	email: string;
	name: string;
	picture?: string;
	verified: boolean;
} {
	return {
		email: apiUser.email,
		name: apiUser.username,
		verified: apiUser.confirmed,
		id: apiUser.id.toString(),
		picture: undefined,
		sinif: apiUser.sinif,
		hedef: apiUser.hedef,
	};
}

/** Saves the grade and goal the student picked and returns what the account now holds. */
export async function updateProfile(
	jwt: string,
	profile: { sinif: number; hedef: Hedef },
): Promise<StudentProfile> {
	const response = await fetch(`${API_URL}/api/profil`, {
		method: 'PUT',
		headers: { Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json' },
		body: JSON.stringify(profile),
	});
	if (!response.ok) throw new Error(`Profil kaydedilemedi (${response.status})`);
	const saved = (await response.json()) as StudentProfile;
	return { sinif: saved.sinif ?? profile.sinif, hedef: saved.hedef ?? profile.hedef };
}

export type EmailSignInProblem = { message: string; unconfirmed?: boolean };

/** The API's English sign-in errors, in Turkish. */
function emailSignInProblem(status: number, message = ''): EmailSignInProblem {
	if (status === 429) {
		return { message: 'Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.' };
	}
	if (/not confirmed/i.test(message)) {
		return {
			message: 'E-posta adresini henüz doğrulamadın. Gelen kutundaki bağlantıya tıkla.',
			unconfirmed: true,
		};
	}
	if (/blocked/i.test(message)) {
		return { message: 'Bu hesap kullanıma kapatılmış. Bize iletişim sayfasından ulaş.' };
	}
	if (status >= 500) return { message: 'Giriş şu anda yapılamıyor. Biraz sonra tekrar dene.' };
	return { message: 'E-posta, kullanıcı adı ya da şifre hatalı.' };
}

/** Sign-in for accounts made with an e-mail address and a password. */
export async function signInWithEmail(
	identifier: string,
	password: string,
): Promise<ApiAuthResponse | EmailSignInProblem> {
	try {
		const response = await fetch(`${API_URL}/api/auth/local`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ identifier: identifier.trim(), password }),
		});
		const body = (await response.json().catch(() => ({}))) as Partial<ApiAuthResponse> & {
			error?: { message?: string };
		};
		if (response.ok && body.jwt && isApiUser(body.user)) return { jwt: body.jwt, user: body.user };
		return emailSignInProblem(response.status, body.error?.message);
	} catch {
		return { message: 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.' };
	}
}

/** The API's English sign-up errors, in Turkish. */
function signUpProblem(status: number, message = ''): string {
	if (status === 429) return 'Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.';
	if (/already taken/i.test(message)) return 'Bu e-posta ya da kullanıcı adı zaten kullanılıyor.';
	if (/password/i.test(message)) return 'Şifre en az 6 karakter olmalı.';
	if (/must be a valid email/i.test(message)) return 'Geçerli bir e-posta adresi yaz.';
	return 'Kayıt tamamlanamadı. Bilgilerini kontrol edip tekrar dene.';
}

/** Opens an account with an e-mail address and a password, and signs it in. */
export async function signUpWithEmail(input: {
	username: string;
	email: string;
	password: string;
	/** The account-text version the student agreed to. */
	onay: string;
}): Promise<ApiAuthResponse | { message: string }> {
	try {
		const response = await fetch(`${API_URL}/api/auth/local/register`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				username: input.username.trim(),
				email: input.email.trim(),
				password: input.password,
				onaySurumu: input.onay,
				davet: await readDavet(),
			}),
		});
		const body = (await response.json().catch(() => ({}))) as Partial<ApiAuthResponse> & {
			error?: { message?: string };
		};
		if (response.ok && body.jwt && isApiUser(body.user)) return { jwt: body.jwt, user: body.user };
		// The account was opened but waits for its e-mail to be confirmed: no session yet.
		if (response.ok && body.user) {
			return {
				message: 'Hesabın açıldı. E-postana gönderdiğimiz bağlantıyla onayla, sonra giriş yap.',
			};
		}
		return { message: signUpProblem(response.status, body.error?.message) };
	} catch {
		return { message: 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.' };
	}
}

/** Sends the confirmation e-mail again; false when it could not be sent. */
export async function resendConfirmationEmail(email: string): Promise<boolean> {
	try {
		const response = await fetch(`${API_URL}/api/auth/send-email-confirmation`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email: email.trim() }),
		});
		return response.ok;
	} catch {
		return false;
	}
}
