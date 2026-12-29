import { usePathname, useRouter } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Pop } from '@/components/shared/motion';
import { withAppReturn } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import { refreshPuan } from '@/stores/puan-store';

function Kutu({
	text,
	action,
	onAction,
}: Readonly<{ text: string; action: string; onAction: () => void }>) {
	const colors = useThemeColors();
	return (
		<View className="flex-row items-center gap-3 rounded-2xl bg-accent/15 px-4 py-3">
			<Pop delay={300}>
				<Sparkles size={20} color={colors.accent} />
			</Pop>
			<Text accessibilityLiveRegion="polite" className="flex-1 text-sm font-bold text-foreground">
				{text}
			</Text>
			<Pressable
				onPress={onAction}
				accessibilityRole="link"
				hitSlop={12}
				className="active:opacity-70"
			>
				<Text className="text-sm font-bold text-primary">{action}</Text>
			</Pressable>
		</View>
	);
}

/** "+70 puan" after a quiz or an exam; nothing when it earned none. */
export function Kazanc({
	puan,
	onLeave,
}: Readonly<{
	puan: number | null | undefined;
	/** Closes what covers the screen (the quiz) before the points open. */
	onLeave?: () => void;
}>) {
	const router = useRouter();
	// Without points too: the day may still count for the week.
	useEffect(refreshPuan, []);
	if (!puan) return null;
	return (
		<Kutu
			text={`+${puan} puan kazandın`}
			action="Puanlarım"
			onAction={() => {
				onLeave?.();
				router.push('/derslerim');
			}}
		/>
	);
}

/** What a guest would have earned, with the way to an account that brings them back here. */
export function MisafirKazanci({ text }: Readonly<{ text: string }>) {
	const router = useRouter();
	const pathname = usePathname();
	return (
		<Kutu
			text={text}
			action="Ücretsiz üye ol"
			onAction={() => router.push(withAppReturn('/kayit-ol', pathname))}
		/>
	);
}
