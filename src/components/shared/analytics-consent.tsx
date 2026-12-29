import { useRouter } from 'expo-router';
import { ChartColumn } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeOutDown, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isAnalyticsAvailable } from '@/lib/analytics';
import { useAnalyticsConsent } from '@/lib/analytics-consent';
import { useThemeColors } from '@/lib/theme';

/**
 * Asks once whether the app may measure usage (Firebase Analytics). Both answers have the same
 * weight, as the KVKK cookie guide asks; the choice can be changed later in Profil →
 * Cihazda Saklananlar. Shown only in builds where analytics actually works.
 */
export function AnalyticsConsentPrompt() {
	const router = useRouter();
	const colors = useThemeColors();
	const insets = useSafeAreaInsets();
	const choice = useAnalyticsConsent((state) => state.choice);
	const choose = useAnalyticsConsent((state) => state.choose);

	if (choice !== null || !isAnalyticsAvailable()) return null;

	return (
		<Animated.View
			entering={SlideInDown.duration(480).delay(300)}
			exiting={FadeOutDown.duration(200)}
			accessibilityViewIsModal={false}
			className="absolute right-4 left-4 rounded-3xl border border-border bg-card p-5"
			style={{
				bottom: insets.bottom + 12,
				shadowColor: '#0f172a',
				shadowOpacity: 0.25,
				shadowRadius: 24,
				shadowOffset: { width: 0, height: 12 },
				elevation: 12,
			}}
		>
			<View className="flex-row items-center gap-3">
				<View className="size-10 items-center justify-center rounded-2xl bg-primary/10">
					<ChartColumn size={20} color={colors.primary} />
				</View>
				<View className="flex-1">
					<Text className="text-[11px] font-semibold tracking-widest text-primary uppercase">
						Kullanım istatistiği
					</Text>
					<Text
						accessibilityRole="header"
						className="font-display text-base tracking-tight text-card-foreground"
					>
						Uygulamayı geliştirmemize yardım eder misin?
					</Text>
				</View>
			</View>
			<Text className="mt-3 text-sm leading-5 text-muted-foreground">
				Hangi ekranların ve denemelerin kullanıldığını Google Analytics (Firebase) ile saymak
				istiyoruz. Veriler Google'ın yurt dışındaki sunucularına gider, reklam için kullanılmaz.
				İzin vermesen de uygulama aynı çalışır.{' '}
				<Text
					className="text-primary underline"
					onPress={() => router.push('/cihazda-saklananlar')}
				>
					Ayrıntılar
				</Text>
			</Text>
			<View className="mt-4 flex-row gap-3">
				<Pressable
					accessibilityRole="button"
					onPress={() => void choose(false)}
					className="flex-1 items-center rounded-full border border-input bg-background py-3 active:bg-muted"
				>
					<Text className="text-sm font-bold text-foreground">İzin verme</Text>
				</Pressable>
				<Pressable
					accessibilityRole="button"
					onPress={() => void choose(true)}
					className="flex-1 items-center rounded-full border border-input bg-background py-3 active:bg-muted"
				>
					<Text className="text-sm font-bold text-foreground">İzin ver</Text>
				</Pressable>
			</View>
		</Animated.View>
	);
}
