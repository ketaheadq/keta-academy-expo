import { StatusBar } from 'expo-status-bar';
import { Platform, Text, View } from 'react-native';

export default function ModalScreen() {
	return (
		<View className="flex-1 items-center justify-center p-6">
			<Text className="mb-4 font-display text-xl tracking-tight text-foreground">Hakkımızda</Text>
			<View className="my-6 h-px w-4/5 bg-border" />

			<Text className="text-center leading-relaxed text-muted-foreground">
				KetaLearn'de 5–12. sınıf derslerini ücretsiz izler, deneme sınavlarını kayıt olmadan çözer
				ve netini hemen görürsün. Eksik konularını gösteren raporu istersen velinle paylaşırsın.
			</Text>

			{/* Use a light status bar on iOS to account for the black space above the modal */}
			<StatusBar style={Platform.OS === 'ios' ? 'light' : 'auto'} />
		</View>
	);
}
