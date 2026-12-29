import { API_URL } from '@/lib/api';

/** What the delete screen needs from GET /api/hesap (the website's settings page reads the rest). */
export type AccountSummary = {
	email: string;
	/** False for accounts made with Google: there is no password to ask for. */
	sifreVar: boolean;
	/** The shared demo learner cannot be deleted. */
	demo: boolean;
};

const headers = (jwt: string) => ({
	Authorization: `Bearer ${jwt}`,
	'Content-Type': 'application/json',
});

export async function getAccount(jwt: string): Promise<AccountSummary> {
	const response = await fetch(`${API_URL}/api/hesap`, { headers: headers(jwt) });
	if (!response.ok) throw new Error(`Hesap bilgisi alınamadı (${response.status})`);
	return (await response.json()) as AccountSummary;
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
		const response = await fetch(`${API_URL}/api/hesap`, {
			method: 'DELETE',
			headers: headers(jwt),
			body: JSON.stringify(proof),
		});
		if (response.ok) return null;
		if (response.status === 401) return 'Oturumunun süresi dolmuş. Tekrar giriş yap.';
		const body = (await response.json().catch(() => null)) as {
			error?: { message?: string };
		} | null;
		// 400 and 409 carry the API's own Turkish reason (wrong password, demo account).
		if (response.status < 500 && response.status !== 404 && body?.error?.message) {
			return body.error.message;
		}
		return 'Hesap şu anda silinemiyor. Biraz sonra tekrar dene.';
	} catch {
		return 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.';
	}
}
