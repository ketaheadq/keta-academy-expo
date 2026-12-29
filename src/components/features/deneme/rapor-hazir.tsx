import { Link } from 'expo-router';
import { ArrowRight, FileText, GraduationCap, Share2, Users } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Share, Text, View } from 'react-native';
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
					Raporun hazırlanıyor, genellikle bir dakikadan kısa sürer…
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
			<Link href={`/rapor/${encodeURIComponent(raporKey)}/veli`} asChild>
				<Pressable className="flex-row items-center justify-center gap-2 rounded-full border border-input bg-card px-6 py-3.5 active:bg-muted">
					<Users size={18} color={colors.foreground} />
					<Text className="text-sm font-bold text-foreground">Velinin numarasını ekle</Text>
				</Pressable>
			</Link>
			<Text className="text-sm text-muted-foreground">
				Linki kaydetmek için kendine ya da veline gönderebilirsin.
			</Text>

			<View className="mt-3 gap-4 rounded-2xl border border-border bg-card p-5">
				<View className="flex-row gap-3">
					<View className="size-11 items-center justify-center rounded-2xl bg-primary/10">
						<GraduationCap size={20} color={colors.primary} />
					</View>
					<View className="flex-1">
						<Text className="font-semibold text-foreground">
							Eksik konuları birebir çalışmak ister misin?
						</Text>
						<Text className="mt-1 text-sm leading-5 text-muted-foreground">
							Raporundaki konularda ders veren öğretmenleri tanı, WhatsApp'tan yaz.
						</Text>
					</View>
				</View>
				<Link href="/ozel-ders" asChild>
					<Pressable className="flex-row items-center justify-center gap-2 rounded-full border border-input bg-card px-5 py-3 active:bg-muted">
						<Text className="text-sm font-semibold text-foreground">Öğretmenleri gör</Text>
						<ArrowRight size={16} color={colors.foreground} />
					</Pressable>
				</Link>
			</View>
		</View>
	);
}
