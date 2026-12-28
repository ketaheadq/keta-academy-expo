import { useRouter } from 'expo-router';
import { Text } from 'react-native';
import { type AracSlug, aracPath } from '@/lib/hesaplama/araclar';
import { appHref, openExternalUrl } from '@/lib/routes';

/** Opens a screen of the app, or the browser for an address on the website. */
export function useSayfaAc() {
	const router = useRouter();
	return (href: string) => {
		if (href.startsWith('https://')) openExternalUrl(href);
		else router.push(appHref(href));
	};
}

/** A link inside a sentence. */
export function MetinBaglantisi({ href, metin }: Readonly<{ href: string; metin: string }>) {
	const sayfaAc = useSayfaAc();
	return (
		<Text
			accessibilityRole="link"
			onPress={() => sayfaAc(href)}
			className="font-semibold text-primary underline"
		>
			{metin}
		</Text>
	);
}

export function AracBaglantisi({ slug, metin }: Readonly<{ slug: AracSlug; metin: string }>) {
	return <MetinBaglantisi href={aracPath(slug)} metin={metin} />;
}
