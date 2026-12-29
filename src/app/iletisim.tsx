import { Stack } from 'expo-router';
import { BookOpen, Clock, Mail, MessageCircle, Phone, Users } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ContactForm } from '@/components/features/contact-form';
import { FaqAccordion } from '@/components/shared/faq-accordion';
import { FORM_SCROLL } from '@/components/shared/form';
import { PageTitle } from '@/components/shared/states';
import { useAsync } from '@/hooks/use-async';
import { getContactPage } from '@/lib/api';
import { openExternalUrl } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import { telUrl } from '@/lib/utils';

const FALLBACK_CONTACT = {
	phone: '05451304287',
	email: 'caglar_yildiz@outlook.com.tr',
};

const HERO_CHIPS = [
	{ icon: Clock, label: '24 saat içinde yanıt' },
	{ icon: Users, label: 'Teknik destek' },
	{ icon: BookOpen, label: 'Dersler ve denemeler hakkında bilgi' },
];

const FAQ_ITEMS = [
	{
		question: 'Özel ders nasıl alabilirim?',
		answer:
			'Öğretmenler sayfamızdan size uygun öğretmeni seçebilir, randevu alabilir ve online veya yüz yüze ders alabilirsiniz.',
	},
	{
		question: 'Ders içerikleri ücretsiz mi?',
		answer:
			'Sitedeki ders videoları, quizler, denemeler ve yazılar ücretsizdir. Yalnızca birebir özel dersler ücretlidir.',
	},
	{
		question: 'Teknik destek nasıl alabilirim?',
		answer: 'Teknik sorunlarınız için telefon veya e-posta ile bizimle iletişime geçebilirsiniz.',
	},
	{
		question: 'Öğretmen olmak istiyorum, nasıl başvurabilirim?',
		answer: "CV'nizi e-posta adresimize gönderebilir veya telefon ile iletişime geçebilirsiniz.",
	},
];

export default function ContactScreen() {
	const colors = useThemeColors();

	const { data } = useAsync(async () => {
		try {
			return await getContactPage();
		} catch {
			return FALLBACK_CONTACT;
		}
	}, []);

	// Editors can leave a single field blank, so fall back per field instead of trusting one object.
	const contact = {
		phone: data?.phone || FALLBACK_CONTACT.phone,
		email: data?.email || FALLBACK_CONTACT.email,
	};

	return (
		<View className="flex-1">
			<Stack.Screen options={{ title: 'İletişim' }} />
			<ScrollView className="flex-1" {...FORM_SCROLL}>
				<PageTitle
					title="Bizimle"
					highlight="iletişime geçin."
					description="Sorularınız, önerileriniz veya destek talepleriniz için buradayız. Size en kısa sürede dönüş yapacağız."
				>
					<View className="flex-row flex-wrap gap-2">
						{HERO_CHIPS.map((chip) => (
							<View
								key={chip.label}
								className="flex-row items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5"
							>
								<chip.icon size={14} color={colors.primary} />
								<Text className="text-sm font-medium text-foreground">{chip.label}</Text>
							</View>
						))}
					</View>
				</PageTitle>

				<View className="px-5 pb-5">
					<ContactForm />

					<View className="mt-6 rounded-3xl border border-border bg-card p-5">
						<Text className="text-sm font-semibold text-muted-foreground">
							Sitenin arkasında kim var?
						</Text>
						<Text className="mt-2 font-display text-lg tracking-tight text-foreground">
							Çağlar Hoca
						</Text>
						<Text className="mt-1 text-sm leading-5 text-muted-foreground">
							KetaLearn'ü Çağlar Hoca yürütür; isteyen velilerle deneme raporunu da o değerlendirir.
						</Text>
					</View>

					<View className="mt-6 rounded-3xl border border-border bg-card p-5">
						<View className="mb-1 flex-row items-center gap-2">
							<MessageCircle size={22} color={colors.primary} />
							<Text className="font-display text-lg tracking-tight text-foreground">
								İletişim Bilgileri
							</Text>
						</View>
						<Text className="mb-5 text-sm text-muted-foreground">
							Bize ulaşmak için aşağıdaki bilgileri kullanabilirsiniz
						</Text>

						<View className="gap-3">
							<View className="flex-row items-start gap-4 rounded-xl bg-secondary p-4">
								<View className="rounded-lg bg-primary p-2">
									<Phone size={18} color={colors.primaryForeground} />
								</View>
								<View className="flex-1">
									<Text className="font-semibold text-foreground">Telefon</Text>
									<Pressable
										accessibilityRole="link"
										onPress={() => openExternalUrl(telUrl(contact.phone))}
										accessibilityLabel={`Ara: ${contact.phone}`}
										hitSlop={8}
										className="self-start active:opacity-70"
									>
										<Text className="font-medium text-primary">{contact.phone}</Text>
									</Pressable>
									<Text className="mt-1 text-sm text-muted-foreground">
										Pazartesi - Cuma: 09:00 - 18:00
									</Text>
								</View>
							</View>

							<View className="flex-row items-start gap-4 rounded-xl bg-secondary p-4">
								<View className="rounded-lg bg-primary p-2">
									<Mail size={18} color={colors.primaryForeground} />
								</View>
								<View className="flex-1">
									<Text className="font-semibold text-foreground">E-posta</Text>
									<Pressable
										accessibilityRole="link"
										onPress={() => openExternalUrl(`mailto:${contact.email}`)}
										accessibilityLabel={`E-posta yaz: ${contact.email}`}
										hitSlop={8}
										className="self-start active:opacity-70"
									>
										<Text className="font-medium text-primary">{contact.email}</Text>
									</Pressable>
									<Text className="mt-1 text-sm text-muted-foreground">
										24 saat içinde yanıt veriyoruz
									</Text>
								</View>
							</View>
						</View>
					</View>

					<View className="mt-6 rounded-3xl border border-border bg-card p-5">
						<Text className="text-center font-display text-lg tracking-tight text-foreground">
							Sıkça Sorulan Sorular
						</Text>
						<Text className="mt-1 mb-4 text-center text-sm text-muted-foreground">
							En çok merak edilen sorular ve yanıtları
						</Text>
						<FaqAccordion items={FAQ_ITEMS} />
					</View>
				</View>
			</ScrollView>
		</View>
	);
}
