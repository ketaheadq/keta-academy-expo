import { setStringAsync } from 'expo-clipboard';
import {
	Check,
	FileText,
	Link2,
	type LucideIcon,
	MessageCircle,
	Share2,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import { openExternalUrl } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';

/** Under a post: send it on, copy its address, or copy the text itself. */
export function BlogShare({ url, title }: Readonly<{ url: string; title: string }>) {
	const [done, setDone] = useState<'link' | 'text' | 'failed' | null>(null);
	const message = `${title} ${url}`;

	useEffect(() => {
		if (!done) return;
		const timer = setTimeout(() => setDone(null), 2500);
		return () => clearTimeout(timer);
	}, [done]);

	const copyLink = async () => {
		await setStringAsync(url);
		setDone('link');
	};
	const copyText = async () => {
		try {
			// The website keeps a plain-text copy of every post beside it.
			const response = await fetch(`${url}.md`);
			if (!response.ok) throw new Error(String(response.status));
			await setStringAsync(await response.text());
			setDone('text');
		} catch {
			setDone('failed');
		}
	};

	return (
		<View className="mt-8 gap-3 border-y border-border py-5">
			<Text className="font-display text-lg tracking-tight text-foreground">
				Yazıyı faydalı bulduysan paylaş
			</Text>
			<View className="flex-row flex-wrap gap-2">
				<ShareButton
					icon={Share2}
					label="Paylaş"
					// Closing the share sheet is not an error.
					onPress={() => void Share.share({ message }).catch(() => {})}
				/>
				<ShareButton
					icon={MessageCircle}
					label="WhatsApp"
					onPress={() => openExternalUrl(`https://wa.me/?text=${encodeURIComponent(message)}`)}
				/>
				<ShareButton
					icon={done === 'link' ? Check : Link2}
					label={done === 'link' ? 'Kopyalandı' : 'Bağlantıyı kopyala'}
					onPress={() => void copyLink()}
				/>
				<ShareButton
					icon={done === 'text' ? Check : FileText}
					label={done === 'text' ? 'Kopyalandı' : 'Metni kopyala'}
					onPress={() => void copyText()}
				/>
			</View>
			{done === 'failed' ? (
				<Text accessibilityRole="alert" className="text-sm text-destructive">
					Metin kopyalanamadı. Bağlantını kontrol edip tekrar dene.
				</Text>
			) : null}
		</View>
	);
}

function ShareButton({
	icon: Icon,
	label,
	onPress,
}: Readonly<{ icon: LucideIcon; label: string; onPress: () => void }>) {
	const colors = useThemeColors();
	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			className="min-h-11 flex-row items-center gap-2 rounded-full border border-border bg-card px-4 active:bg-muted"
		>
			<Icon size={16} color={colors.primary} />
			<Text className="text-sm font-semibold text-foreground">{label}</Text>
		</Pressable>
	);
}
