import { usePathname, useRouter } from 'expo-router';
import { FileDown } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { downloadPrintablePdf } from '@/lib/printable-pdf';
import { withAppReturn } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import { useJWT } from '@/stores/auth-store';

/**
 * Downloads a printable PDF for members; signed-out students are sent to sign in first. An
 * error stays on the button until the next tap.
 */
export function PrintablePdfButton({
	path,
	fileName,
	label,
	signedOutLabel,
	returnTo,
	onDownloaded,
}: Readonly<{
	path: string;
	fileName: string;
	label: string;
	signedOutLabel: string;
	/** Where to come back after signing in; this screen when left out. */
	returnTo?: string;
	onDownloaded?: () => void;
}>) {
	const jwt = useJWT();
	const router = useRouter();
	const pathname = usePathname();
	const colors = useThemeColors();
	const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');

	const download = async () => {
		if (!jwt) {
			router.push(withAppReturn('/giris', returnTo ?? pathname));
			return;
		}
		setState('loading');
		try {
			await downloadPrintablePdf(path, fileName, jwt);
			onDownloaded?.();
			setState('idle');
		} catch (error) {
			console.error('PDF could not be downloaded', error);
			setState('error');
		}
	};

	const labels = {
		idle: jwt ? label : signedOutLabel,
		loading: 'PDF hazırlanıyor...',
		error: 'PDF indirilemedi, tekrar dene',
	};

	return (
		<Pressable
			onPress={() => void download()}
			disabled={state === 'loading'}
			accessibilityRole="button"
			accessibilityState={{ busy: state === 'loading', disabled: state === 'loading' }}
			className="flex-row items-center justify-center gap-2 rounded-full border border-input bg-card px-5 py-3 active:bg-muted disabled:opacity-50"
		>
			<FileDown size={16} color={colors.foreground} />
			<Text className="text-sm font-semibold text-foreground">{labels[state]}</Text>
		</Pressable>
	);
}
