import * as Clipboard from 'expo-clipboard';
import { Check, Copy, MessageCircle, UserPlus } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { AYLIK_DAVET_SINIRI, PUAN, type PuanOzeti } from '@/lib/puan';
import { openExternalUrl, SITE_ORIGIN } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';

/** The member's invitation link, to copy or send on WhatsApp. It opens on the website. */
export function DavetKarti({ davet }: Readonly<{ davet: PuanOzeti['davet'] }>) {
	const colors = useThemeColors();
	const [copied, setCopied] = useState(false);
	const url = `${SITE_ORIGIN}/davet/${davet.kod}`;
	const message = `KetaLearn'de ders izleyip deneme çözüyorum, ücretsiz. Bu bağlantıyla üye olup ilk quizini ya da denemeni bitirirsen ikimiz de ${PUAN.davet} puan kazanıyoruz: ${url}`;

	useEffect(() => {
		if (!copied) return;
		const timer = setTimeout(() => setCopied(false), 2000);
		return () => clearTimeout(timer);
	}, [copied]);

	const copy = async () => {
		try {
			await Clipboard.setStringAsync(url);
			setCopied(true);
		} catch {
			Alert.alert('Bağlantı kopyalanamadı', url);
		}
	};

	const CopyIcon = copied ? Check : Copy;
	return (
		<View className="rounded-3xl border border-border bg-card p-5">
			<View className="flex-row items-center gap-3">
				<View className="size-11 items-center justify-center rounded-xl bg-secondary">
					<UserPlus size={20} color={colors.primary} />
				</View>
				<Text
					accessibilityRole="header"
					className="flex-1 font-display text-lg tracking-tight text-foreground"
				>
					Arkadaşını davet et
				</Text>
			</View>
			<Text className="mt-3 text-sm leading-5 text-muted-foreground">
				Bağlantınla üye olup ilk quizini ya da denemesini bitirince ikiniz de {PUAN.davet} puan
				kazanırsınız.
			</Text>
			<View className="mt-4 rounded-xl bg-secondary px-3 py-2.5">
				<Text selectable numberOfLines={1} className="text-sm text-secondary-foreground">
					{url.replace(/^https?:\/\//, '')}
				</Text>
			</View>
			<View className="mt-3 gap-2">
				<Pressable
					onPress={() => openExternalUrl(`https://wa.me/?text=${encodeURIComponent(message)}`)}
					accessibilityRole="button"
					className="flex-row items-center justify-center gap-2 rounded-full bg-primary py-3.5 active:bg-primary/90"
				>
					<MessageCircle size={16} color={colors.primaryForeground} />
					<Text className="text-sm font-bold text-primary-foreground">WhatsApp'tan gönder</Text>
				</Pressable>
				<Pressable
					onPress={() => void copy()}
					accessibilityRole="button"
					className="flex-row items-center justify-center gap-2 rounded-full border border-input bg-card py-3.5 active:bg-muted"
				>
					<CopyIcon size={16} color={copied ? colors.success : colors.foreground} />
					<Text accessibilityLiveRegion="polite" className="text-sm font-bold text-foreground">
						{copied ? 'Kopyalandı' : 'Bağlantıyı kopyala'}
					</Text>
				</Pressable>
			</View>
			{davet.katilan > 0 ? (
				<Text className="mt-4 text-sm text-muted-foreground">
					{davet.katilan} arkadaşın üye oldu. Bu ay {davet.buAy} / {AYLIK_DAVET_SINIRI} davetten
					puan aldın.
				</Text>
			) : null}
		</View>
	);
}
