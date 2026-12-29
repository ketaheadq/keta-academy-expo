import { Stack, useRouter } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import { ChartColumn, PlayCircle, Smartphone } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';
import { Reveal } from '@/components/shared/motion';
import { HESAP_METNI_SURUMU } from '@/lib/account-consent';
import { isAnalyticsAvailable } from '@/lib/analytics';
import { ANALITIK_METNI_SURUMU, useAnalyticsConsent } from '@/lib/analytics-consent';
import { openExternalUrl } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';

type Kayit = { ad: string; amac: string; sure: string; saglayici: string };

/**
 * What the app keeps on the device, the app's counterpart of the web's cookie list
 * (frontend cookie-consent.tsx), with the switch for usage statistics (Firebase Analytics,
 * shown only in builds where it is set up). Update it whenever a stored key is added or removed.
 */
const CIHAZDA: Kayit[] = [
	{
		ad: 'auth-storage',
		amac: 'Giriş yaptığında oturumunu açık tutar.',
		sure: 'Çıkış yapana kadar',
		saglayici: 'KetaLearn',
	},
	{
		ad: 'theme-storage',
		amac: 'Açık, koyu ya da sistem teması seçimini hatırlar.',
		sure: 'Sen değiştirene kadar',
		saglayici: 'KetaLearn',
	},
	{
		ad: 'keta-hesap-onayi',
		amac: `Hizmet Şartları'nı kabul ettiğini ve aydınlatma metnini okuduğunu bu cihazda hatırlar (sürüm ${HESAP_METNI_SURUMU}).`,
		sure: '12 ay',
		saglayici: 'KetaLearn',
	},
	{
		ad: 'keta-google-auth-state',
		amac: 'Google ile girişi güvenle tamamlamak için tek kullanımlık doğrulama bilgisi.',
		sure: 'Giriş bitince silinir',
		saglayici: 'KetaLearn',
	},
	{
		ad: 'deneme-draft-*',
		amac: 'Yarım kalan deneme sınavını kaldığın yerden sürdürmeni sağlar.',
		sure: 'Deneme bitince silinir',
		saglayici: 'KetaLearn',
	},
	{
		ad: 'deneme-sonuc-*',
		amac: 'Bitirdiğin denemenin sonucunu, ekrandan çıksan da yeniden gösterir.',
		sure: '24 saat ya da denemeyi yeniden çözene kadar',
		saglayici: 'KetaLearn',
	},
	{
		ad: 'keta-deneme-raporlari',
		amac: 'Çözdüğün denemelerin raporlarının bağlantılarını ana sayfada gösterir.',
		sure: '12 ay ya da sen kaldırana kadar',
		saglayici: 'KetaLearn',
	},
];

/** Firebase Analytics, only with the student's permission (src/lib/analytics-consent.ts). */
const ANALITIK: Kayit[] = [
	{
		ad: 'Firebase uygulama kimliği (app instance ID)',
		amac: 'Kullanımı cihaz bazında sayar: hangi ekranlar açıldı, hangi deneme başladı ya da bitti.',
		sure: 'İzni geri alana ya da uygulamayı silene kadar',
		saglayici: 'Google LLC (ABD)',
	},
	{
		ad: 'keta-analitik-tercihi',
		amac: `Kullanım istatistiğine izin verip vermediğini hatırlar (sürüm ${ANALITIK_METNI_SURUMU}).`,
		sure: '12 ay',
		saglayici: 'KetaLearn',
	},
];

const VIDEO: Kayit[] = [
	{
		ad: 'YouTube çerezleri (ör. YSC, VISITOR_INFO1_LIVE)',
		amac: 'Ders videosunu oynatır, oynatıcı ayarlarını ve güvenliğini sağlar.',
		sure: 'Oturum – 6 ay',
		saglayici: 'Google LLC (ABD)',
	},
];

export default function StoredOnDeviceScreen() {
	const router = useRouter();
	const colors = useThemeColors();
	const analyticsAvailable = isAnalyticsAvailable();
	const analitik = useAnalyticsConsent((state) => state.choice === true);
	const choose = useAnalyticsConsent((state) => state.choose);

	return (
		<View className="flex-1">
			<Stack.Screen options={{ title: 'Cihazda Saklananlar' }} />
			<ScrollView className="flex-1" contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
				<Reveal>
					<Text className="font-display text-2xl tracking-tight text-foreground">
						Cihazında neler saklanıyor?
					</Text>
					<Text className="mt-2 text-base leading-6 text-muted-foreground">
						{analyticsAvailable
							? 'Uygulama reklam aracı kullanmaz; kullanım istatistiğini yalnızca izin verirsen ölçer. Uygulamanın çalışması için gerekenler cihazının şifreli deposunda tutulur; her birinin ne kadar kaldığı altında yazıyor.'
							: 'Uygulama reklam ya da analitik aracı kullanmaz. Aşağıdakiler yalnızca uygulamanın çalışması için cihazının şifreli deposunda tutulur; her birinin ne kadar kaldığı altında yazıyor.'}
					</Text>
				</Reveal>

				<Reveal delay={80}>
					<Bolum
						icon={Smartphone}
						baslik="Uygulamanın çalışması için"
						aciklama="Yalnızca KetaLearn kullanır, kimseyle paylaşılmaz."
						kayitlar={CIHAZDA}
					/>
				</Reveal>

				{analyticsAvailable ? (
					<Reveal delay={120}>
						<Bolum
							icon={ChartColumn}
							baslik="Kullanım istatistiği"
							aciklama="Hangi ekranların ve denemelerin kullanıldığını Google Analytics (Firebase) ile sayar. İsteğe bağlıdır; veriler Google'ın yurt dışındaki sunucularına gider ve reklam için kullanılmaz. Kapatınca bu cihazın analitik kimliği silinir."
							kayitlar={ANALITIK}
							kontrol={
								<Switch
									value={analitik}
									onValueChange={(value) => void choose(value)}
									accessibilityLabel="Kullanım istatistiği"
									trackColor={{ true: colors.primary, false: colors.border }}
									thumbColor="#ffffff"
								/>
							}
						/>
					</Reveal>
				) : null}

				<Reveal delay={160}>
					<Bolum
						icon={PlayCircle}
						baslik="Ders videoları"
						aciklama="Bir ders videosu açıldığında YouTube oynatıcısı yüklenir ve YouTube (Google) kendi çerezlerini kullanır. Bu çerezler Google'ın gizlilik politikasına tabidir; veriler yurt dışındaki sunuculara gider."
						kayitlar={VIDEO}
					/>
				</Reveal>

				<Reveal delay={240}>
					<Text className="mt-6 text-center text-sm leading-6 text-muted-foreground">
						Kişisel verilerin nasıl işlendiği{' '}
						<Text
							className="text-primary underline"
							onPress={() => router.push('/gizlilik-politikasi')}
						>
							Gizlilik Politikası
						</Text>
						'nda; YouTube'un kullandıkları{' '}
						<Text
							className="text-primary underline"
							onPress={() => openExternalUrl('https://policies.google.com/privacy?hl=tr')}
						>
							Google Gizlilik Politikası
						</Text>
						'nda anlatılır.
					</Text>
				</Reveal>
			</ScrollView>
		</View>
	);
}

function Bolum({
	icon: Icon,
	baslik,
	aciklama,
	kayitlar,
	kontrol,
}: Readonly<{
	icon: LucideIcon;
	baslik: string;
	aciklama: string;
	kayitlar: Kayit[];
	kontrol?: ReactNode;
}>) {
	const colors = useThemeColors();

	return (
		<View className="mt-6 rounded-3xl border border-border bg-card p-5">
			<View className="flex-row items-center gap-2">
				<Icon size={18} color={colors.primary} />
				<Text className="flex-1 font-display text-base tracking-tight text-card-foreground">
					{baslik}
				</Text>
				{kontrol}
			</View>
			<Text className="mt-2 text-sm leading-5 text-muted-foreground">{aciklama}</Text>
			<View className="mt-4 gap-2.5">
				{kayitlar.map((kayit) => (
					<View key={kayit.ad} className="rounded-2xl border border-border bg-background px-4 py-3">
						<Text className="font-mono text-xs text-card-foreground" selectable>
							{kayit.ad}
						</Text>
						<Text className="mt-1 text-sm leading-5 text-muted-foreground">{kayit.amac}</Text>
						<View className="mt-2 flex-row flex-wrap gap-x-4 gap-y-1">
							<Text className="text-xs text-muted-foreground">Süre: {kayit.sure}</Text>
							<Text className="text-xs text-muted-foreground">Sağlayıcı: {kayit.saglayici}</Text>
						</View>
					</View>
				))}
			</View>
		</View>
	);
}
