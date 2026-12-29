import { Link, Stack, useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { FlyingText } from '@/components/shared/flying-text';
import { NotFoundDrawing } from '@/components/shared/not-found-drawing';

export default function NotFoundScreen() {
	const router = useRouter();

	return (
		<>
			<Stack.Screen options={{ title: 'Sayfa Bulunamadı' }} />
			<View className="flex-1 items-center justify-center gap-4 px-8">
				<NotFoundDrawing />
				<FlyingText
					text="Bu sayfaya ulaşamadık."
					className="font-display-bold text-[26px] leading-[32px] tracking-tight text-foreground"
				/>
				<Text className="text-center text-muted-foreground">
					Kaldırılmış ya da adresi değişmiş olabilir.
				</Text>

				<View className="mt-2 flex-row gap-3">
					<Link
						href="/"
						className="items-center rounded-full bg-primary px-6 py-3 active:bg-primary/90"
					>
						<Text className="text-sm font-bold text-primary-foreground">Ana Sayfaya Git</Text>
					</Link>
					<Pressable
						accessibilityRole="button"
						onPress={() => router.back()}
						className="items-center rounded-full border border-input bg-card px-6 py-3 active:bg-muted"
					>
						<Text className="text-sm font-bold text-secondary-foreground">Geri Git</Text>
					</Pressable>
				</View>
			</View>
		</>
	);
}
