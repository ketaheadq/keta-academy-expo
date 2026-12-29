import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { API_URL } from '@/lib/api';

const TYPES = {
	pdf: { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' },
	json: { mimeType: 'application/json', UTI: 'public.json' },
};

/**
 * Downloads a file from the API (a printable PDF, the member's own data) and hands it to the
 * system sheet, where the student saves, prints or sends it. `jwt` is for members-only files.
 */
export async function downloadFile(
	path: string,
	fileName: `${string}.${keyof typeof TYPES}`,
	jwt?: string | null,
) {
	const url = `${API_URL}/api/${path}`;
	const headers: Record<string, string> = jwt ? { Authorization: `Bearer ${jwt}` } : {};
	if (Platform.OS === 'web') {
		await saveInBrowser(url, fileName, headers);
		return;
	}
	const folder = new Directory(Paths.cache, 'indirilenler');
	folder.create({ intermediates: true, idempotent: true });
	removeOwnData(folder);
	const file = await File.downloadFileAsync(url, new File(folder, fileName), {
		headers,
		idempotent: true,
	});
	try {
		await Sharing.shareAsync(file.uri, fileName.endsWith('.json') ? TYPES.json : TYPES.pdf);
	} finally {
		// The member's own data must not stay behind in the cache. On iOS the sheet is closed by
		// now. On Android the call returns once an app is picked, and that app reads the file
		// afterwards, so there the copy is removed with the next download instead.
		if (Platform.OS === 'ios' && fileName.endsWith('.json')) file.delete();
	}
}

/** Removes the copies of members' own data that an earlier download left in the cache. */
function removeOwnData(folder: Directory) {
	try {
		for (const item of folder.list()) {
			if (item instanceof File && item.name.endsWith('.json')) item.delete();
		}
	} catch {
		// A copy that cannot be removed now is tried again with the next download.
	}
}

async function saveInBrowser(url: string, fileName: string, headers: Record<string, string>) {
	const response = await fetch(url, { headers });
	if (!response.ok) throw new Error(`Dosya indirilemedi (${response.status})`);
	const href = URL.createObjectURL(await response.blob());
	const link = document.createElement('a');
	link.href = href;
	link.download = fileName;
	link.click();
	URL.revokeObjectURL(href);
}
