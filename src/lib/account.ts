import { API_URL } from '@/lib/api';
import type { ApiAuthResponse } from '@/lib/auth';

/** The account screens' calls to /api/hesap (the website's frontend/src/lib/account.ts). */

const USERNAME_MIN = 3;
export const USERNAME_MAX = 30;
export const PASSWORD_MIN = 6;

/** How long an e-mailed verification code can be used. */
export const EPOSTA_KODU_DAKIKA = 15;

/**
 * What is wrong with a new username, in Turkish, or null. No "@": sign-in looks a member up by
 * e-mail or username, so a name shaped like an address could stand in for someone else's.
 */
export function usernameProblem(value: string): string | null {
	const name = value.trim();
	if (name.length < USERNAME_MIN) return `Kullanıcı adı en az ${USERNAME_MIN} karakter olmalı.`;
	if (name.length > USERNAME_MAX) {
		return `Kullanıcı adı en fazla ${USERNAME_MAX} karakter olabilir.`;
	}
	if (name.includes('@')) return 'Kullanıcı adında @ işareti olamaz.';
	return null;
}

/** Whether the text looks like an e-mail address: something@domain.tld, without spaces. */
export function isEmail(value: string): boolean {
	if (value.length > 254 || /\s/.test(value)) return false;
	const [name, domain, ...rest] = value.split('@');
	if (!name || !domain || rest.length) return false;
	const dot = domain.lastIndexOf('.');
	return dot > 0 && domain.length - dot > 2;
}

/** GET /api/hesap. */
export type AccountSummary = {
	username: string;
	email: string;
	/** The member showed the address is theirs: a code sent to it, or a Google sign-in. */
	epostaDogrulandi: boolean;
	/** False for accounts made with Google: there is no password to ask for or change. */
	sifreVar: boolean;
	/** The shared demo learner: its name, password and the account itself cannot be changed. */
	demo: boolean;
	createdAt: string;
};

/** A refused request, with the API's own message when it sent one. */
class AccountError extends Error {
	constructor(
		readonly status: number,
		message: string,
	) {
		super(message);
	}
}

/** What to tell the member: the API's own reason for a refusal, else a general one. */
export function accountProblem(error: unknown): string {
	if (error instanceof AccountError) {
		if (error.status === 401) return 'Oturumunun süresi dolmuş. Tekrar giriş yap.';
		// The one reason the API gives in English.
		if (/current password/i.test(error.message)) return 'Mevcut şifren hatalı.';
		// 502: the e-mail with the code could not be sent, and the API says so in Turkish.
		if (error.status === 502 && error.message) return error.message;
		if (error.status < 500 && error.status !== 404 && error.message) return error.message;
	}
	return 'İşlem tamamlanamadı. Bağlantını kontrol edip tekrar dene.';
}

async function call<T>(jwt: string, path: string, init?: RequestInit): Promise<T> {
	const response = await fetch(`${API_URL}/api/${path}`, {
		...init,
		headers: { Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json' },
	});
	const body = await response.json().catch(() => null);
	if (!response.ok) throw new AccountError(response.status, body?.error?.message ?? '');
	return body as T;
}

export const getAccount = (jwt: string) => call<AccountSummary>(jwt, 'hesap');

/** Returns the stored username. */
export async function renameAccount(jwt: string, username: string): Promise<string> {
	const body = JSON.stringify({ username });
	return (await call<{ username: string }>(jwt, 'hesap', { method: 'PUT', body })).username;
}

/**
 * First step of moving the account to another e-mail address: the current password is checked
 * and a code goes to the new address. Returns that address; `confirmEmailCode` finishes the move.
 */
export async function requestEmailChange(
	jwt: string,
	email: string,
	password: string,
): Promise<string> {
	const body = JSON.stringify({ email, password });
	return (await call<{ bekleyen: string }>(jwt, 'hesap', { method: 'PUT', body })).bekleyen;
}

/** E-mails a code to the account's own address, to verify it. */
export async function sendEmailCode(jwt: string): Promise<void> {
	await call(jwt, 'hesap/eposta-kodu', { method: 'POST' });
}

/** Confirms the newest code. Returns the account's (now verified) address. */
export async function confirmEmailCode(jwt: string, kod: string): Promise<string> {
	const body = JSON.stringify({ kod });
	return (await call<{ email: string }>(jwt, 'hesap/eposta-kodu', { method: 'PUT', body })).email;
}

/** Changes the password and returns the new session, which replaces the old one. */
export function changePassword(jwt: string, currentPassword: string, password: string) {
	return call<ApiAuthResponse>(jwt, 'auth/change-password', {
		method: 'POST',
		body: JSON.stringify({ currentPassword, password, passwordConfirmation: password }),
	});
}

/**
 * Deletes the account and everything stored under it (DELETE /api/hesap). The proof is the
 * password, or for an account without one the account's e-mail address typed out. Returns null
 * when the account is gone, else what to tell the member.
 */
export async function deleteAccount(
	jwt: string,
	proof: { password: string } | { onay: string },
): Promise<string | null> {
	try {
		await call(jwt, 'hesap', { method: 'DELETE', body: JSON.stringify(proof) });
		return null;
	} catch (error) {
		return accountProblem(error);
	}
}
