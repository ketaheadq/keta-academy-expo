import { trackEvent } from '@/lib/analytics';

/**
 * The website's GA4 events (frontend/src/lib/deneme-tracking.ts and contact.ts), with the
 * same names and parameters so app and web land in the same reports. `kaynak` matches what
 * the app sends to the backend with each exam.
 */
type DenemeEvent =
	| 'deneme_sayfasi_goruntuleme'
	| 'deneme_baslat'
	| 'deneme_bitir'
	/** A parent's number was left for a call about the report. */
	| 'rapor_talebi'
	| 'rapor_ac_tiklama'
	| 'rapor_paylas'
	/** The free 15-minute call about the report was opened on WhatsApp. */
	| 'rapor_gorusme_tiklama'
	/** "Bu soruda hata var" was sent. */
	| 'soru_hata_bildirimi'
	| 'video_cozum'
	| 'pdf_indir';

export function trackDeneme(
	event: DenemeEvent,
	deneme: string,
	extra: Record<string, string | number | boolean> = {},
) {
	trackEvent(event, { deneme, kaynak: 'mobil-uygulama', ...extra });
}

/** A tutor contact (WhatsApp or phone): GA4's recommended lead event, as on the web. */
export function trackTutorLead(method: 'whatsapp' | 'phone', tutor: string) {
	trackEvent('generate_lead', { method, tutor });
}
