import { Link, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Check, GraduationCap, HelpCircle, Sparkles, Trophy, Users } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { EmailSignUp, type SentCode } from '@/components/features/auth/email-sign-up';
import { EmailCode } from '@/components/features/settings/email-code';
import { AccountConsentFields, useAccountConsent } from '@/components/shared/account-consent';
import { BrandMark } from '@/components/shared/brand-mark';
import { FORM_SCROLL } from '@/components/shared/form';
import { useAsync } from '@/hooks/use-async';
import { sendEmailCode } from '@/lib/account';
import { HESAP_METNI_SURUMU } from '@/lib/account-consent';
import { readDavet } from '@/lib/davet';
import { afterSignInPath } from '@/lib/onboarding';
import { PUAN } from '@/lib/puan';
import { appHref, safeAppReturnPath, withAppReturn } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import { useAuthError, useAuthLoading, useAuthStore } from '@/stores/auth-store';

const FEATURES = [
	{
		icon: GraduationCap,
		title: 'Ücretsiz Dersler',
		description: '5–12. sınıf konu anlatımları ve deneme sınavları',
	},
	{
		icon: Trophy,
		title: 'İlerlemenizi Takip Edin',
		description: 'İzlediğiniz dersler ve sonuçlarınız hesabınızda saklanır',
	},
	{
		icon: HelpCircle,
		title: 'Etkileşimli Quizler',
		description: 'Bilginizi ilgi çekici değerlendirmelerle test edin',
	},
	{
		icon: Users,
		title: 'Veliye Rapor',
		description: 'Deneme sonrası konu konu raporu velinizle paylaşın',
	},
];

const BENEFITS = [
	'Tüm derslere ücretsiz erişim',
	'İlerleme takibi',
	'Deneme sonuçlarınız tek yerde',
];

/** After an e-mail sign-up: the account is open, its address still needs the code sent to it. */
function VerifyStep({ code, onDone }: Readonly<{ code: SentCode; onDone: () => void }>) {
	return (
		<ScrollView
			testID="sign-up-verify"
			className="flex-1"
			contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
			{...FORM_SCROLL}
		>
			<View className="gap-5 rounded-3xl border border-border bg-card p-5">
				<View className="gap-1">
					<Text
						accessibilityRole="header"
						className="font-display text-xl tracking-tight text-foreground"
					>
						Hesabın açıldı. E-postanı doğrula
					</Text>
					<Text className="text-sm leading-5 text-muted-foreground">
						Şimdi geçersen sonra Ayarlar'dan doğrulayabilirsin.
					</Text>
				</View>
				<EmailCode
					jwt={code.jwt}
					email={code.email}
					resend={() => sendEmailCode(code.jwt)}
					onConfirmed={onDone}
					onCancel={onDone}
					cancelLabel="Şimdilik geç"
				/>
			</View>
		</ScrollView>
	);
}

export default function SignUpScreen() {
	const router = useRouter();
	const { returnTo: requestedReturnTo } = useLocalSearchParams<{ returnTo?: string }>();
	const returnTo = safeAppReturnPath(requestedReturnTo);
	const isLoading = useAuthLoading();
	const error = useAuthError();
	const signInWithGoogle = useAuthStore((state) => state.signInWithGoogle);
	const colors = useThemeColors();
	// A new account always asks, even on a device that agreed before.
	const consent = useAccountConsent();
	const { data: davet } = useAsync(readDavet);
	const [code, setCode] = useState<SentCode | null>(null);

	const leave = () => {
		const auth = useAuthStore.getState();
		router.replace(appHref(afterSignInPath(auth.user, auth.returnTo ?? returnTo)));
	};

	const handleGoogleSignIn = async () => {
		if (!(await consent.require())) return;
		if (await signInWithGoogle(returnTo, HESAP_METNI_SURUMU)) leave();
	};

	if (code) {
		return (
			<View className="flex-1">
				<Stack.Screen options={{ title: 'Kayıt Ol' }} />
				<VerifyStep code={code} onDone={leave} />
			</View>
		);
	}

	return (
		<View className="flex-1">
			<Stack.Screen options={{ title: 'Kayıt Ol' }} />
			<ScrollView
				testID="sign-up-scroll"
				className="flex-1"
				contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
				{...FORM_SCROLL}
			>
				<View className="items-center py-6">
					<View className="mb-5">
						<BrandMark size={72} />
					</View>
					<View className="mb-4 flex-row items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-2">
						<Sparkles size={14} color={colors.primary} />
						<Text className="text-xs font-bold text-primary">Yeni</Text>
						<Text className="text-xs text-primary">Eğitim yolculuğunuzun ilk adımı</Text>
					</View>
					<Text className="text-center font-display text-2xl leading-tight tracking-tight text-foreground">
						Öğrenme Yolculuğunuza Bugün Başlayın
					</Text>
					<Text className="mt-3 text-center text-base leading-relaxed text-muted-foreground">
						Kaliteli eğitim içeriklerine erişim sağlayın, ilerlemenizi takip edin ve akademik
						hedeflerinize ulaşın.
					</Text>
				</View>

				<View className="flex-row flex-wrap gap-3">
					{FEATURES.map((feature) => (
						<View
							key={feature.title}
							className="rounded-3xl border border-border bg-card p-4"
							style={{ flexGrow: 1, flexBasis: '45%' }}
						>
							<View className="mb-3 size-10 items-center justify-center rounded-full bg-primary/10">
								<feature.icon size={20} color={colors.primary} />
							</View>
							<Text className="text-sm font-bold text-foreground">{feature.title}</Text>
							<Text className="mt-1 text-xs leading-5 text-muted-foreground">
								{feature.description}
							</Text>
						</View>
					))}
				</View>

				<View className="mt-6 rounded-3xl border border-border bg-card p-5">
					<Text className="text-center font-display text-lg tracking-tight text-foreground">
						Hesabınızı Oluşturun
					</Text>
					<Text className="mt-1 mb-5 text-center text-sm text-muted-foreground">
						KetaLearn'e katılın ve potansiyelinizi açığa çıkarın
					</Text>

					{davet ? (
						<Text className="mb-4 rounded-2xl bg-secondary px-4 py-3 text-sm leading-5 text-secondary-foreground">
							Davetle geldin: ilk quizini ya da denemeni bitirince {PUAN.davet} puan kazanırsın.
						</Text>
					) : null}

					{error ? (
						<View className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3">
							<Text className="text-sm text-destructive">{error}</Text>
						</View>
					) : null}

					<AccountConsentFields consent={consent} />

					<Pressable
						accessibilityRole="button"
						onPress={handleGoogleSignIn}
						disabled={isLoading}
						accessibilityState={{ busy: isLoading, disabled: isLoading }}
						className="flex-row items-center justify-center gap-2 rounded-full bg-primary py-3.5 active:bg-primary/90 disabled:opacity-60"
					>
						{isLoading ? (
							<>
								<ActivityIndicator size="small" color={colors.primaryForeground} />
								<Text className="text-sm font-bold text-primary-foreground">
									Hesap oluşturuluyor...
								</Text>
							</>
						) : (
							<Text className="text-sm font-bold text-primary-foreground">Google ile Kayıt Ol</Text>
						)}
					</Pressable>

					<View className="my-5 flex-row items-center gap-2">
						<View className="h-px flex-1 bg-border" />
						<Text className="text-sm text-muted-foreground">ya da e-posta ile</Text>
						<View className="h-px flex-1 bg-border" />
					</View>

					<EmailSignUp
						requireConsent={consent.require}
						onSignedUp={(sent) => (sent ? setCode(sent) : leave())}
					/>

					<View className="mt-5 border-t border-border pt-4">
						<Text className="mb-3 text-sm font-semibold text-foreground">
							Neler elde edeceksiniz:
						</Text>
						<View className="gap-2">
							{BENEFITS.map((benefit) => (
								<View key={benefit} className="flex-row items-center gap-2">
									<Check size={16} color={colors.success} />
									<Text className="flex-1 text-sm text-muted-foreground">{benefit}</Text>
								</View>
							))}
						</View>
					</View>

					<View className="mt-5 border-t border-border pt-4">
						<Text className="text-center text-sm text-muted-foreground">
							Zaten hesabınız var mı?{' '}
							<Link href={withAppReturn('/giris', returnTo)}>
								<Text className="font-medium text-primary">Buradan giriş yapın</Text>
							</Link>
						</Text>
					</View>
				</View>
			</ScrollView>
		</View>
	);
}
