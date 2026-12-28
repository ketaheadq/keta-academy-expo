import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { API_URL } from '@/lib/api';

/**
 * Downloads a members-only printable PDF (questions only, no answer key) and hands it to the
 * system sheet, where the student saves, prints or sends it.
 */
export async function downloadPrintablePdf(path: string, fileName: string, jwt: string) {
	const url = `${API_URL}/api/${path}`;
	const headers = { Authorization: `Bearer ${jwt}` };
	if (Platform.OS === 'web') {
		await saveInBrowser(url, fileName, headers);
		return;
	}
	const folder = new Directory(Paths.cache, 'pdf');
	folder.create({ intermediates: true, idempotent: true });
	const file = await File.downloadFileAsync(url, new File(folder, fileName), {
		headers,
		idempotent: true,
	});
	await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
}

async function saveInBrowser(url: string, fileName: string, headers: Record<string, string>) {
	const response = await fetch(url, { headers });
	if (!response.ok) throw new Error(`PDF indirilemedi (${response.status})`);
	const href = URL.createObjectURL(await response.blob());
	const link = document.createElement('a');
	link.href = href;
	link.download = fileName;
	link.click();
	URL.revokeObjectURL(href);
}
