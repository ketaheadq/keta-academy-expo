import { Link, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { BookOpen, Shield, Users } from 'lucide-react-native';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { EmailSignIn } from '@/components/features/auth/email-sign-in';
import { AccountConsentFields, useAccountConsent } from '@/components/shared/account-consent';
import { BrandMark } from '@/components/shared/brand-mark';
import { FORM_SCROLL } from '@/components/shared/form';
import { HESAP_METNI_SURUMU } from '@/lib/account-consent';
import { afterSignInPath } from '@/lib/onboarding';
import { appHref, safeAppReturnPath, withAppReturn } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import {
	useAuthError,
	useAuthLoading,
	useAuthStore,
	useIsAuthenticated,
	useUser,
} from '@/stores/auth-store';

export default function SignInScreen() {
	const router = useRouter();
	const { returnTo: requestedReturnTo } = useLocalSearchParams<{ returnTo?: string }>();
	const returnTo = safeAppReturnPath(requestedReturnTo);
	const user = useUser();
	const isAuthenticated = useIsAuthenticated();
	const isLoading = useAuthLoading();
	const error = useAuthError();
	const signInWithGoogle = useAuthStore((state) => state.signInWithGoogle);
	const signOut = useAuthStore((state) => state.signOut);
	const clearError = useAuthStore((state) => state.clearError);
	const colors = useThemeColors();
	// Google creates the account on a first sign-in; a device that already agreed isn't asked again.
	const consent = useAccountConsent({ remember: true });

	useEffect(() => {
		clearError();
	}, [clearError]);

	const leave = () => {
		const auth = useAuthStore.getState();
		router.replace(appHref(afterSignInPath(auth.user, auth.returnTo ?? returnTo)));
	};

	const handleGoogleSignIn = async () => {
		if (!(await consent.require())) return;
		if (await signInWithGoogle(returnTo, HESAP_METNI_SURUMU)) leave();
	};

	return (
		<View className="flex-1">
			<Stack.Screen options={{ title: 'Giriş Yap' }} />
			<ScrollView
				testID="sign-in-scroll"
				className="flex-1"
				contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
				{...FORM_SCROLL}
			>
				{isAuthenticated ? (
					<View className="flex-1 items-center gap-4 py-16">
						<BrandMark size={64} />
						<Text className="text-center font-display text-xl tracking-tight text-foreground">
							{user?.name ?? 'KetaLearn'}
						</Text>
						{user?.email ? (
							<Text className="text-center text-sm text-muted-foreground">{user.email}</Text>
						) : null}
						<Pressable
							accessibilityRole="button"
							onPress={() => void signOut()}
							className="mt-4 rounded-full border border-input bg-card px-8 py-3 active:bg-muted"
						>
							<Text className="text-sm font-bold text-secondary-foreground">Çıkış Yap</Text>
						</Pressable>
					</View>
				) : (
					<>
						<View className="items-center py-6">
							<View className="mb-5">
								<BrandMark size={72} />
							</View>
							<Text className="font-display text-2xl tracking-tight text-foreground">
								Tekrar hoş geldin.
							</Text>
							<Text className="mt-2 text-center text-muted-foreground">
								Kaldığın yerden devam etmek için giriş yap
							</Text>
						</View>

						<View className="rounded-3xl border border-border bg-card p-5">
							<Text className="text-center font-display text-lg tracking-tight text-foreground">
								KetaLearn'e Giriş
							</Text>
							<Text className="mt-1 mb-5 text-center text-sm text-muted-foreground">
								Derslerine eriş, ilerlemeni takip et
							</Text>

							{error ? (
								<View className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3">
									<Text className="text-sm text-destructive">{error}</Text>
								</View>
							) : null}

							<AccountConsentFields
								consent={consent}
								note="Google ile ilk girişinde hesabın oluşturulur. Devam etmeden önce:"
							/>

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
											Giriş yapılıyor...
										</Text>
									</>
								) : (
									<Text className="text-sm font-bold text-primary-foreground">
										Google ile Devam Et
									</Text>
								)}
							</Pressable>

							<View className="my-5 flex-row items-center gap-2">
								<View className="h-px flex-1 bg-border" />
								<Text className="text-sm text-muted-foreground">ya da</Text>
								<View className="h-px flex-1 bg-border" />
							</View>

							<EmailSignIn onSignedIn={leave} />

							<View className="my-5 flex-row items-center gap-2">
								<View className="h-px flex-1 bg-border" />
								<Text className="text-sm text-muted-foreground">Neden üye olmalı?</Text>
								<View className="h-px flex-1 bg-border" />
							</View>

							<View className="gap-3">
								<View className="flex-row items-center gap-3">
									<Shield size={16} color={colors.primary} />
									<Text className="flex-1 text-sm text-muted-foreground">
										Güvenli ve şifrelenmiş kimlik doğrulama
									</Text>
								</View>
								<View className="flex-row items-center gap-3">
									<Users size={16} color={colors.primary} />
									<Text className="flex-1 text-sm text-muted-foreground">
										Google ile tek tıkla ya da e-postanla giriş
									</Text>
								</View>
								<View className="flex-row items-center gap-3">
									<BookOpen size={16} color={colors.primary} />
									<Text className="flex-1 text-sm text-muted-foreground">
										İlerlemen ve deneme sonuçların tüm cihazlarında
									</Text>
								</View>
							</View>

							<View className="mt-5 border-t border-border pt-4">
								<Text className="text-center text-sm text-muted-foreground">
									Hesabın yok mu?{' '}
									<Link href={withAppReturn('/kayit-ol', returnTo)}>
										<Text className="font-medium text-primary">Buradan kayıt ol</Text>
									</Link>
								</Text>
							</View>
						</View>
					</>
				)}
			</ScrollView>
		</View>
	);
}
