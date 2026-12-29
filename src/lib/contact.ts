import { trackEvent } from '@/lib/analytics';
import { API_URL } from '@/lib/api';

/** The contact form's call to /api/iletisim-mesajlari (frontend/src/lib/contact.ts). */

export const ILETISIM_KATEGORILERI = [
	{ value: 'genel', label: 'Genel Bilgi' },
	{ value: 'teknik_destek', label: 'Teknik Destek' },
	{ value: 'ozel_ders', label: 'Özel Ders' },
	{ value: 'is_birligi', label: 'İş Birliği' },
	{ value: 'geri_bildirim', label: 'Geri Bildirim' },
] as const;
export type IletisimKategori = (typeof ILETISIM_KATEGORILERI)[number]['value'];

type IletisimMesaji = {
	kategori: IletisimKategori;
	adSoyad: string;
	eposta: string;
	telefon: string;
	konu: string;
	mesaj: string;
	kvkkOnayi: boolean;
};

/**
 * Sends a contact message; null when it was stored, else what to tell the visitor. With a
 * member's JWT it is linked to their account; an expired token (401) must not block the form,
 * so the call is repeated without it.
 */
export async function sendContactMessage(
	input: IletisimMesaji,
	jwt: string | null,
): Promise<string | null> {
	const send = (token: string | null) =>
		fetch(`${API_URL}/api/iletisim-mesajlari`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				...(token ? { Authorization: `Bearer ${token}` } : {}),
			},
			// `website` is the web form's trap for bots: always empty when a person writes.
			body: JSON.stringify({ ...input, kaynak: 'mobil-uygulama', website: '' }),
		});
	try {
		let response = await send(jwt);
		if (jwt && response.status === 401) response = await send(null);
		if (!response.ok) {
			const body = await response.json().catch(() => null);
			return body?.error?.message || 'Bir sorun oluştu, lütfen tekrar deneyin.';
		}
		trackEvent('generate_lead', { method: 'iletisim_formu', kategori: input.kategori });
		return null;
	} catch {
		return 'Bağlantı sorunu, lütfen tekrar deneyin.';
	}
}
