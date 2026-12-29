import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { NumaraFormu } from '@/components/features/deneme/numara-formu';
import { FORM_SCROLL } from '@/components/shared/form';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { useAsync } from '@/hooks/use-async';
import { getRaporOzeti, raporUrl } from '@/lib/deneme';
import { openExternalUrl } from '@/lib/routes';

export default function VeliPage() {
	const { key } = useLocalSearchParams<{ key: string }>();
	const router = useRouter();
	const { data: rapor, loading, error, reload } = useAsync(() => getRaporOzeti(key), [key]);

	if (loading) {
		return (
			<>
				<Stack.Screen options={{ title: 'Raporu velinle paylaş' }} />
				<LoadingState />
			</>
		);
	}

	if (error) {
		return (
			<>
				<Stack.Screen options={{ title: 'Rapor yüklenemedi' }} />
				<ErrorState message={error} onRetry={reload} />
			</>
		);
	}

	if (!rapor) {
		return (
			<>
				<Stack.Screen options={{ title: 'Rapor bulunamadı' }} />
				<View className="flex-1 items-center justify-center">
					<EmptyState
						title="Rapor bulunamadı"
						description="Linki rapordaki haliyle açtığınızdan emin olun."
						actionLabel="Deneme sınavlarına git"
						onAction={() => router.replace('/deneme-sinavlari')}
					/>
				</View>
			</>
		);
	}

	return (
		<>
			<Stack.Screen options={{ title: 'Raporu velinle paylaş' }} />
			<ScrollView
				className="flex-1"
				contentContainerStyle={{ padding: 16, gap: 20 }}
				{...FORM_SCROLL}
			>
				<View className="gap-2">
					<Text className="text-sm font-semibold text-muted-foreground">{rapor.denemeBaslik}</Text>
					<Text
						accessibilityRole="header"
						className="font-display text-2xl tracking-tight text-foreground"
					>
						Raporu birlikte <Text className="text-primary">değerlendirelim.</Text>
					</Text>
					<Text className="text-base leading-6 text-muted-foreground">
						Çağlar Hoca velini arasın, hangi konulardan başlayacağınızı birlikte konuşsunlar.
					</Text>
				</View>

				<NumaraFormu raporKey={key} denemeBaslik={rapor.denemeBaslik} />

				{rapor.hazir ? (
					<Pressable
						onPress={() => openExternalUrl(raporUrl(key))}
						className="items-center active:opacity-70"
					>
						<Text className="text-sm text-muted-foreground underline">Raporu tekrar aç (PDF)</Text>
					</Pressable>
				) : null}
			</ScrollView>
		</>
	);
}
