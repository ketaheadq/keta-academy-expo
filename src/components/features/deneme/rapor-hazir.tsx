import { FileText, Share2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Share, Text, View } from 'react-native';
import { RaporOgretmeni } from '@/components/features/deneme/rapor-ogretmeni';
import { trackDeneme } from '@/lib/analytics-events';
import { getRaporOzeti, raporUrl } from '@/lib/deneme';
import { openExternalUrl } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';

const POLL_MS = 3000;
const GIVE_UP_MS = 3 * 60 * 1000;

/**
 * Waits for the PDF report (prepared in the background, usually within a minute), then offers to
 * open it or share its link from the system share sheet. After three minutes the buttons appear
 * anyway: the link itself reports "being prepared" until the file is ready.
 */
export function RaporHazir({
	raporKey,
	denemeBaslik,
}: Readonly<{ raporKey: string; denemeBaslik: string }>) {
	const colors = useThemeColors();
	const [ready, setReady] = useState(false);
	const [timedOut, setTimedOut] = useState(false);

	useEffect(() => {
		const started = Date.now();
		let stopped = false;
		let timer: ReturnType<typeof setTimeout>;
		const check = async () => {
			const rapor = await getRaporOzeti(raporKey).catch(() => null);
			if (stopped) return;
			if (rapor?.hazir) {
				setReady(true);
				return;
			}
			if (Date.now() - started > GIVE_UP_MS) {
				setTimedOut(true);
				return;
			}
			timer = setTimeout(() => void check(), POLL_MS);
		};
		void check();
		return () => {
			stopped = true;
			clearTimeout(timer);
		};
	}, [raporKey]);

	if (!ready && !timedOut) {
		return (
			<View className="mt-3 flex-row items-center gap-2">
				<ActivityIndicator size="small" color={colors.primary} />
				<Text className="flex-1 text-sm text-foreground">
					PDF raporun hazırlanıyor, genellikle bir dakikadan kısa sürer…
				</Text>
			</View>
		);
	}

	const url = raporUrl(raporKey);
	const shareText = `KetaLearn ${denemeBaslik} deneme raporum: ${url}`;
	const share = () => {
		trackDeneme('rapor_paylas', denemeBaslik);
		// Closing the share sheet is not an error; a device without one falls back to WhatsApp.
		Share.share({ message: shareText }).catch(() =>
			openExternalUrl(`https://wa.me/?text=${encodeURIComponent(shareText)}`),
		);
	};

	return (
		<View className="mt-3 gap-3">
			{timedOut && !ready ? (
				<Text className="text-sm text-muted-foreground">
					Hazırlanması biraz uzun sürüyor. Linki birkaç dakika sonra açabilirsin.
				</Text>
			) : null}
			<Pressable
				testID="report-open"
				onPress={() => {
					trackDeneme('rapor_ac_tiklama', denemeBaslik);
					openExternalUrl(url);
				}}
				accessibilityRole="link"
				className="flex-row items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 active:bg-primary/90"
			>
				<FileText size={18} color={colors.primaryForeground} />
				<Text className="text-sm font-bold text-primary-foreground">PDF raporunu aç</Text>
			</Pressable>
			<Pressable
				onPress={share}
				accessibilityRole="button"
				className="flex-row items-center justify-center gap-2 rounded-full border border-input bg-card px-6 py-3.5 active:bg-muted"
			>
				<Share2 size={18} color={colors.foreground} />
				<Text className="text-sm font-bold text-foreground">Raporu paylaş</Text>
			</Pressable>
			<Text className="text-sm text-muted-foreground">
				Linki kaydetmek için kendine ya da veline gönderebilirsin.
			</Text>

			<RaporOgretmeni denemeBaslik={denemeBaslik} />
		</View>
	);
}
