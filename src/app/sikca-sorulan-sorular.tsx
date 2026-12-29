import { Link, Stack } from 'expo-router';
import { HelpCircle, MessageCircle } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { FaqAccordion } from '@/components/shared/faq-accordion';
import { openExternalUrl } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';

const FAQ_ITEMS = [
	{
		question: 'KetaLearn nedir?',
		answer:
			"KetaLearn, 5–12. sınıf öğrencileri için YouTube'daki konu anlatımı videolarını sınıf ve konu sırasıyla bir araya getiren, ücretsiz konu quizleri ve deneme sınavları sunan bir eğitim sitesidir. Sitede listelenen bağımsız öğretmenlerden isteyen veliler birebir özel ders de alabilir.",
	},
	{
		question: 'Deneme sınavları nasıl çalışır?',
		answer:
			'Denemeyi kayıt olmadan başlatırsınız, süre siz başlayınca işler. Bitirince netinizi, soruların cevaplarını ve konu konu başarınızı hemen görürsünüz. Hangi konularda eksik olduğunuzu gösteren PDF raporu da form doldurmadan, ücretsiz açılır.',
	},
	{
		question: 'Ders videolarına nasıl ulaşabilirim?',
		answer:
			'Dersler sekmesinden sınıfınızı ve dersinizi seçin. Seçtiğiniz dersin konu anlatımı videoları sırayla listelenir; videoları izlemek için üyelik gerekmez. Videolar bize ait değildir: yayınlandıkları YouTube kanalından gösterilir, hakları kanal sahiplerine aittir.',
	},
	{
		question: 'Özel ders nasıl alabilirim?',
		answer:
			"Özel Ders sayfasından bir öğretmen seçip WhatsApp'tan yazabilir ya da arayabilirsiniz. Öğretmenler ilk dersi ücretsiz verir. Ücreti, ders saatlerini ve ödemeyi öğretmenle doğrudan kararlaştırırsınız; KetaLearn özel ders vermez, öğretmenleri listeler. Deneme raporunuz varsa öğretmeninize gönderin; dersi eksik konulara göre planlayabilir.",
	},
	{
		question: 'KetaLearn ücretsiz mi?',
		answer:
			'Evet. Ders videoları, quizler, deneme sınavları, analiz raporu, blog yazıları ve üyelik ücretsizdir; sitede hiçbir şey için ödeme alınmaz. Özel Ders sayfasında listelenen bağımsız öğretmenler ise birebir dersi kendi ücretleriyle verir: saat ücretini her öğretmen kendisi belirler ve profilinde yazar, ödemeyi öğretmenle doğrudan kararlaştırırsınız. KetaLearn bu derslerden ne sizden ne de öğretmenden ücret ya da komisyon alır.',
	},
	{
		question: 'İlerlememi nasıl takip edebilirim?',
		answer:
			'Ücretsiz üye olduğunuzda izlediğiniz dersler, quiz sonuçlarınız ve denemeleriniz Derslerim sayfasında saklanır.',
	},
];

export default function FaqScreen() {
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
						Sıkça sorulan sorular.
					</Text>
					<Text className="mt-3 text-center text-base leading-relaxed text-muted-foreground">
						KetaLearn hakkında merak ettiğiniz her şey burada. Eğer aradığınız cevabı bulamazsanız
						bizimle iletişime geçmekten çekinmeyin.
					</Text>
				</View>

				<View className="gap-3 px-5 pb-8">
					<FaqAccordion items={FAQ_ITEMS} initialOpen={0} />
				</View>

				<View className="mx-5 mb-10 items-center rounded-2xl bg-muted p-6">
					<View className="mb-4 flex-row items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5">
						<MessageCircle size={14} color={colors.primary} />
						<Text className="text-xs font-medium text-primary">Hâlâ sorunuz mu var?</Text>
					</View>
					<Text className="text-center font-display text-lg tracking-tight text-foreground">
						Aklınıza takılan her şeyi bize sorabilirsiniz.
					</Text>
					<View className="mt-6 w-full gap-3">
						<Pressable
							accessibilityRole="link"
							onPress={() => openExternalUrl('mailto:keta.hq@outlook.com')}
							className="items-center rounded-full bg-primary py-3.5 active:bg-primary/90"
						>
							<Text className="text-sm font-bold text-primary-foreground">Bize Ulaşın</Text>
						</Pressable>
						<Link
							href="/iletisim"
							className="items-center rounded-full border border-input bg-card py-3.5 active:bg-muted"
						>
							<Text className="text-sm font-bold text-secondary-foreground">
								İletişim bilgileri
							</Text>
						</Link>
					</View>
				</View>
			</ScrollView>
		</View>
	);
}
