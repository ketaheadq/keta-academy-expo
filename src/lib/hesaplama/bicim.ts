import { formatNumberTR } from '@/lib/utils';

/**
 * "18,33" style number, at most `basamak` decimals. Hermes' Intl is partial, so it is rounded by
 * hand, on the number's written digits like the website's Intl does: 1.005 becomes 1,01, where
 * `toFixed` would give 1,00.
 */
export function sayi(value: number, basamak = 2): string {
	const mutlak = Math.abs(value);
	// Too small to show, and written as "1e-7", which has no digits to cut.
	if (mutlak < 1e-6) return '0';
	const [tam, kesir = ''] = mutlak.toString().split('.');
	const kesik = Number(tam + kesir.slice(0, basamak).padEnd(basamak, '0'));
	const yuvarlak = (kesik + (Number(kesir[basamak] ?? 0) >= 5 ? 1 : 0)) / 10 ** basamak;
	return formatNumberTR(value < 0 && yuvarlak !== 0 ? -yuvarlak : yuvarlak);
}

const ALFABE = 'abcçdefgğhıijklmnoöpqrsştuüvwxyz';

function harfSirasi(harf: string): number {
	if (harf === 'I') return ALFABE.indexOf('ı');
	if (harf === 'İ') return ALFABE.indexOf('i');
	return ALFABE.indexOf(harf.toLowerCase());
}

/** Turkish alphabetical order, without relying on the device's `localeCompare` locales. */
export function turkceKarsilastir(a: string, b: string): number {
	const uzunluk = Math.min(a.length, b.length);
	for (let i = 0; i < uzunluk; i++) {
		const fark = harfSirasi(a[i]) - harfSirasi(b[i]);
		if (fark !== 0) return fark;
	}
	return a.length - b.length;
}
