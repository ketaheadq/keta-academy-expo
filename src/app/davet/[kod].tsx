import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, BookOpen, ClipboardCheck, Sparkles } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Reveal } from '@/components/shared/motion';
import { EmptyState } from '@/components/shared/states';
import { davetKodu, saveDavet } from '@/lib/davet';
import { PUAN } from '@/lib/puan';
import { useThemeColors } from '@/lib/theme';
import { useIsAuthenticated } from '@/stores/auth-store';

const STEPS = [
	{ icon: BookOpen, text: '5–12. sınıf konu anlatımları ve ders sonu quizleri' },
	{ icon: ClipboardCheck, text: 'Deneme sınavları, netin ve konu konu raporun' },
	{ icon: Sparkles, text: `İlk quizini ya da denemeni bitirince ikinize de ${PUAN.davet} puan` },
];

/** Where an invitation link lands. It doesn't say who sent it: members are mostly minors. */
export default function DavetScreen() {
	const router = useRouter();
	const colors = useThemeColors();
	const kod = davetKodu(useLocalSearchParams<{ kod: string }>().kod);
	const isMember = useIsAuthenticated();

	useEffect(() => {
		if (kod && !isMember) void saveDavet(kod);
	}, [kod, isMember]);

	if (!kod) {
		return (
			<View className="flex-1 justify-center">
				<Stack.Screen options={{ title: 'Davet' }} />
				<EmptyState
					title="Bu davet bağlantısı geçerli değil"
					description="Bağlantının tamamını kopyaladığından emin ol."
					actionLabel="Ana sayfaya git"
					onAction={() => router.replace('/')}
				/>
			</View>
		);
	}

	return (
		<ScrollView className="flex-1" contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
			<Stack.Screen options={{ title: 'Davet' }} />
			<View className="pt-4 pb-8">
				<Text
					accessibilityRole="header"
					className="text-center font-display-bold text-[30px] leading-[36px] tracking-tight text-foreground"
				>
					Arkadaşın seni <Text className="text-primary">birlikte çalışmaya</Text> çağırıyor.
				</Text>
				<Text className="mt-3 text-center text-base text-muted-foreground">
					KetaLearn'de dersler ve denemeler ücretsiz.
				</Text>
			</View>
			<Reveal delay={120}>
				<View className="gap-4 rounded-3xl border border-border bg-card p-5">
					{STEPS.map((step) => (
						<View key={step.text} className="flex-row items-center gap-3">
							<View className="size-10 items-center justify-center rounded-xl bg-secondary">
								<step.icon size={20} color={colors.primary} />
							</View>
							<Text className="flex-1 font-medium text-foreground">{step.text}</Text>
						</View>
					))}
				</View>
			</Reveal>
			<View className="mt-8 items-center gap-4">
				<Pressable
					onPress={() => router.push(isMember ? '/derslerim' : '/kayit-ol')}
					accessibilityRole="button"
					className="flex-row items-center justify-center gap-2 self-stretch rounded-full bg-primary py-4 active:bg-primary/90"
				>
					<Text className="text-sm font-bold text-primary-foreground">
						{isMember ? 'Derslerime git' : 'Ücretsiz üye ol'}
					</Text>
					<ArrowRight size={16} color={colors.primaryForeground} />
				</Pressable>
				<Pressable
					onPress={() => router.push('/deneme-sinavlari')}
					accessibilityRole="link"
					hitSlop={10}
				>
					<Text className="font-semibold text-primary">Önce denemelere bak</Text>
				</Pressable>
			</View>
		</ScrollView>
	);
}
