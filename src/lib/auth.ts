import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { API_URL } from '@/lib/api';
import { safeAppReturnPath } from '@/lib/routes';
import { secureStorage } from '@/lib/storage';

WebBrowser.maybeCompleteAuthSession();

export interface ApiUser {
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

	const authUrl = `${API_URL}/api/auth/google?mobile=true&redirect=${encodeURIComponent(redirectUri)}${
		onay ? `&onay=${encodeURIComponent(onay)}` : ''
	}`;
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

export function toAppUser(apiUser: ApiUser): {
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
	};
}
