import { Link, Stack } from 'expo-router';
import { ChevronDown, ChevronUp, HelpCircle, MessageCircle } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { openExternalUrl } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';

const FAQ_ITEMS = [
	{
		question: 'KetaLearn nedir?',
		answer:
			"KetaLearn, 5–12. sınıf öğrencileri için YouTube'daki konu anlatımı videolarını sınıf ve konu sırasıyla bir araya getiren, ücretsiz konu quizleri ve deneme sınavları sunan bir eğitim sitesidir. İsteyen veliler öğretmenlerimizden birebir özel ders de alabilir.",
	},
	{
		question: 'Deneme sınavları nasıl çalışır?',
		answer:
			'Denemeyi kayıt olmadan başlatırsınız, süre siz başlayınca işler. Bitirince doğru, yanlış ve boş sayınızı hemen görürsünüz. İsterseniz hangi konularda eksik olduğunuzu gösteren PDF raporunu da ücretsiz alabilirsiniz.',
	},
	{
		question: 'Ders videolarına nasıl ulaşabilirim?',
		answer:
			'Dersler sekmesinden sınıfınızı ve dersinizi seçin. Seçtiğiniz dersin konu anlatımı videoları sırayla listelenir; videoları izlemek için üyelik gerekmez. Videolar bize ait değildir: yayınlandıkları YouTube kanalından gösterilir, hakları kanal sahiplerine aittir.',
	},
	{
		question: 'Özel ders nasıl alabilirim?',
		answer:
			"Özel Ders sayfasından bir öğretmen seçip WhatsApp'tan yazabilir ya da arayabilirsiniz. İlk ders ücretsizdir. Deneme raporunuz varsa öğretmeninize gönderin; ders doğrudan eksik konulardan başlasın.",
	},
	{
		question: 'KetaLearn ücretsiz mi?',
		answer:
			'Ders videoları, quizler, deneme sınavları, analiz raporu ve blog yazıları ücretsizdir. Yalnızca birebir özel dersler ücretlidir; saat ücreti her öğretmenin profilinde yazar.',
	},
	{
		question: 'İlerlememi nasıl takip edebilirim?',
		answer:
			'Ücretsiz üye olduğunuzda izlediğiniz dersler, quiz sonuçlarınız ve denemeleriniz Derslerim sayfasında saklanır.',
	},
];

export default function FaqScreen() {
	const [openIndex, setOpenIndex] = useState(0);
	const colors = useThemeColors();

	return (
		<View className="flex-1">
			<Stack.Screen options={{ title: 'Sıkça Sorulan Sorular' }} />
			<ScrollView className="flex-1">
				<View className="px-5 pt-10 pb-6">
					<View className="mb-4 flex-row items-center justify-center">
						<View className="size-14 items-center justify-center rounded-full bg-primary/10">
							<HelpCircle size={28} color={colors.primary} />
						</View>
					</View>
					<Text className="text-center font-display text-2xl tracking-tight text-foreground">
						Sıkça Sorulan Sorular
					</Text>
					<Text className="mt-3 text-center text-base leading-relaxed text-muted-foreground">
						KetaLearn hakkında merak ettiğiniz her şey burada. Eğer aradığınız cevabı bulamazsanız
						bizimle iletişime geçmekten çekinmeyin.
					</Text>
				</View>

				<View className="gap-3 px-5 pb-8">
					{FAQ_ITEMS.map((item, index) => {
						const open = openIndex === index;
						return (
							<View
								key={item.question}
								className={cn(
									'overflow-hidden rounded-2xl border bg-card',
									open ? 'border-primary' : 'border-input',
								)}
							>
								<Pressable
									accessibilityState={{ expanded: open }}
									onPress={() => setOpenIndex(open ? -1 : index)}
									className="flex-row items-center justify-between gap-3 p-4 active:bg-muted"
								>
									<Text className="flex-1 text-sm font-semibold text-foreground">
										{item.question}
									</Text>
									{open ? (
										<ChevronUp size={18} color={colors.primary} />
									) : (
										<ChevronDown size={18} color={colors.mutedForeground} />
									)}
								</Pressable>
								{open ? (
									<View className="border-t border-border px-4 py-3">
										<Text className="text-sm leading-relaxed text-muted-foreground">
											{item.answer}
										</Text>
									</View>
								) : null}
							</View>
						);
					})}
				</View>

				<View className="mx-5 mb-10 items-center rounded-2xl bg-muted p-6">
					<View className="mb-4 flex-row items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5">
						<MessageCircle size={14} color={colors.primary} />
						<Text className="text-xs font-medium text-primary">Hala sorunuz mu var?</Text>
					</View>
					<Text className="text-center font-display text-lg tracking-tight text-foreground">
						Size daha fazla yardımcı olabiliriz
					</Text>
					<Text className="mt-2 text-center text-sm leading-relaxed text-muted-foreground">
						Özel ders ya da site hakkında sormak istedikleriniz için tıklayın.
					</Text>
					<View className="mt-6 w-full gap-3">
						<Pressable
							onPress={() => openExternalUrl('mailto:info@ketalearn.cloud')}
							className="items-center rounded-full bg-primary py-3.5 active:bg-primary/90"
						>
							<Text className="text-sm font-bold text-primary-foreground">Bize Ulaşın</Text>
						</Pressable>
						<Link
							href="/iletisim"
							className="items-center rounded-full border border-input bg-card py-3.5 active:bg-muted"
						>
							<Text className="text-sm font-bold text-secondary-foreground">İletişim Formu</Text>
						</Link>
					</View>
				</View>
			</ScrollView>
		</View>
	);
}
