import { useRouter } from 'expo-router';
import {
	ArrowRight,
	ClipboardCheck,
	GraduationCap,
	type LucideIcon,
	Play,
	X,
} from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { hedefTitle } from '@/lib/onboarding';
import { useThemeColors } from '@/lib/theme';
import { useUser } from '@/stores/auth-store';

/** Closing the card hides it until the app is started again. */
let promptDismissed = false;

function ShortcutRow({
	icon: Icon,
	title,
	text,
	onPress,
}: Readonly<{
	icon: LucideIcon;
	title: string;
	text: string;
	onPress: () => void;
}>) {
	const colors = useThemeColors();
	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="link"
			className="flex-row items-center gap-4 rounded-2xl border border-border bg-card p-4 active:bg-muted"
		>
			<View className="size-11 items-center justify-center rounded-xl bg-secondary">
				<Icon size={20} color={colors.primary} />
			</View>
			<View className="flex-1">
				<Text className="font-semibold text-foreground">{title}</Text>
				<Text className="text-sm text-muted-foreground">{text}</Text>
			</View>
			<ArrowRight size={16} color={colors.mutedForeground} />
		</Pressable>
	);
}

function GradePrompt() {
	const router = useRouter();
	const colors = useThemeColors();
	const [hidden, setHidden] = useState(promptDismissed);
	if (hidden) return null;
	return (
		<View className="mx-5 mb-10 flex-row items-center gap-3 rounded-2xl border border-border bg-card p-4">
			<Pressable
				onPress={() => router.push('/hosgeldin')}
				accessibilityRole="link"
				className="flex-1 flex-row items-center gap-3 active:opacity-70"
			>
				<View className="size-11 items-center justify-center rounded-xl bg-secondary">
					<GraduationCap size={20} color={colors.primary} />
				</View>
				<View className="flex-1">
					<Text className="font-semibold text-foreground">Kaçıncı sınıftasın?</Text>
					<Text className="text-sm text-muted-foreground">
						Sınıfını seç, sana uygun dersleri gösterelim
					</Text>
				</View>
			</Pressable>
			<Pressable
				onPress={() => {
					promptDismissed = true;
					setHidden(true);
				}}
				accessibilityRole="button"
				accessibilityLabel="Kapat"
				hitSlop={10}
				className="size-8 items-center justify-center rounded-full active:bg-muted"
			>
				<X size={16} color={colors.mutedForeground} />
			</Pressable>
		</View>
	);
}

/** Home, under the hero: shortcuts to the member's own grade, or a card that asks for it. */
export function ForYourGrade() {
	const router = useRouter();
	const user = useUser();
	if (user?.sinif === null) return <GradePrompt />;
	if (!user?.sinif) return null;
	const { sinif, hedef } = user;
	const exam = hedef === 'lgs' || hedef === 'yks' ? hedefTitle(hedef) : null;
	return (
		<View className="mb-10 gap-3 px-5">
			<Text
				accessibilityRole="header"
				className="font-display-bold text-xl tracking-tight text-foreground"
			>
				Senin için
			</Text>
			<ShortcutRow
				icon={Play}
				title={`${sinif}. sınıf dersleri`}
				text="Sınıfının bütün konu anlatımları"
				onPress={() => router.push({ pathname: '/courses', params: { sinif, istek: Date.now() } })}
			/>
			<ShortcutRow
				icon={ClipboardCheck}
				title={exam ? `${exam} denemeleri` : 'Deneme sınavları'}
				text="Çöz, netini ve eksiklerini gör"
				onPress={() => router.push('/deneme-sinavlari')}
			/>
		</View>
	);
}

/** "Derslerim": the saved grade and goal, with a way to change them. */
export function ProfileSummary() {
	const router = useRouter();
	const colors = useThemeColors();
	const user = useUser();
	if (!user) return null;
	const goal = hedefTitle(user.hedef);
	return (
		<View className="flex-row flex-wrap items-center gap-2 rounded-2xl border border-border bg-card px-4 py-3">
			<GraduationCap size={18} color={colors.primary} />
			<Text className="flex-1 text-sm font-semibold text-foreground">
				{user.sinif ? `${user.sinif}. sınıf` : 'Sınıf seçilmedi'}
				{goal ? ` · ${goal}` : ''}
			</Text>
			<Pressable
				onPress={() => router.push('/hosgeldin')}
				accessibilityRole="link"
				hitSlop={8}
				className="active:opacity-70"
			>
				<Text className="text-sm font-semibold text-primary">
					{user.sinif ? 'Değiştir' : 'Sınıfını seç'}
				</Text>
			</Pressable>
		</View>
	);
}
