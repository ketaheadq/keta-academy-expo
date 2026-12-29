import { Eye, EyeOff, MailCheck } from 'lucide-react-native';
import { type ComponentRef, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { type EmailSignInProblem, resendConfirmationEmail, signInWithEmail } from '@/lib/auth';
import { useThemeColors } from '@/lib/theme';
import { useAuthStore } from '@/stores/auth-store';

const FIELD = 'h-12 rounded-xl border border-input bg-background px-4 text-base text-foreground';

/** Sign-in for accounts made with e-mail and password on the website. */
export function EmailSignIn({ onSignedIn }: Readonly<{ onSignedIn: () => void }>) {
	const colors = useThemeColors();
	const setAuth = useAuthStore((state) => state.setAuth);
	const [identifier, setIdentifier] = useState('');
	const [password, setPassword] = useState('');
	const [showPassword, setShowPassword] = useState(false);
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState<EmailSignInProblem | null>(null);
	const [resent, setResent] = useState<'sent' | 'failed' | null>(null);
	const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

	const submit = async () => {
		if (busy) return;
		setResent(null);
		if (!identifier.trim() || !password) {
			setProblem({ message: 'E-posta adresini ve şifreni yaz.' });
			return;
		}
		setBusy(true);
		setProblem(null);
		const result = await signInWithEmail(identifier, password);
		setBusy(false);
		if ('message' in result) {
			setProblem(result);
			return;
		}
		setAuth(result.jwt, result.user);
		onSignedIn();
	};

	const resend = async () => {
		setResent((await resendConfirmationEmail(identifier)) ? 'sent' : 'failed');
	};

	const canResend = problem?.unconfirmed && identifier.includes('@') && resent !== 'sent';
	const PasswordIcon = showPassword ? EyeOff : Eye;

	return (
		<View className="gap-4">
			{problem ? (
				<View
					accessibilityRole="alert"
					className="gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3"
				>
					<Text className="text-sm text-destructive">{problem.message}</Text>
					{canResend ? (
						<Pressable onPress={() => void resend()} accessibilityRole="button" hitSlop={8}>
							<Text className="text-sm font-semibold text-destructive underline">
								Doğrulama e-postasını yeniden gönder
							</Text>
						</Pressable>
					) : null}
					{resent === 'failed' ? (
						<Text className="text-sm text-destructive">
							E-posta gönderilemedi. Biraz sonra tekrar dene.
						</Text>
					) : null}
				</View>
			) : null}
			{resent === 'sent' ? (
				<View className="flex-row items-start gap-2 rounded-xl bg-secondary px-4 py-3">
					<MailCheck size={16} color={colors.primary} />
					<Text className="flex-1 text-sm text-secondary-foreground">
						Doğrulama bağlantısını {identifier.trim()} adresine yeniden gönderdik.
					</Text>
				</View>
			) : null}

			<View className="gap-1.5">
				<Text className="text-sm font-semibold text-foreground">E-posta ya da kullanıcı adı</Text>
				<TextInput
					testID="sign-in-identifier"
					accessibilityLabel="E-posta ya da kullanıcı adı"
					value={identifier}
					onChangeText={setIdentifier}
					autoCapitalize="none"
					autoCorrect={false}
					autoComplete="username"
					keyboardType="email-address"
					textContentType="username"
					selectionColor={colors.primary}
					returnKeyType="next"
					submitBehavior="submit"
					onSubmitEditing={() => passwordRef.current?.focus()}
					className={FIELD}
				/>
			</View>
			<View className="gap-1.5">
				<Text className="text-sm font-semibold text-foreground">Şifre</Text>
				<View className="justify-center">
					<TextInput
						ref={passwordRef}
						testID="sign-in-password"
						accessibilityLabel="Şifre"
						value={password}
						onChangeText={setPassword}
						secureTextEntry={!showPassword}
						autoCapitalize="none"
						autoCorrect={false}
						autoComplete="current-password"
						textContentType="password"
						selectionColor={colors.primary}
						returnKeyType="go"
						onSubmitEditing={() => void submit()}
						className={`${FIELD} pr-13`}
					/>
					<Pressable
						onPress={() => setShowPassword((shown) => !shown)}
						accessibilityRole="button"
						accessibilityLabel={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
						className="absolute right-1.5 size-10 items-center justify-center rounded-lg active:bg-muted"
					>
						<PasswordIcon size={18} color={colors.mutedForeground} />
					</Pressable>
				</View>
			</View>
			<Pressable
				testID="sign-in-email"
				onPress={() => void submit()}
				disabled={busy}
				accessibilityRole="button"
				accessibilityState={{ busy, disabled: busy }}
				className="flex-row items-center justify-center gap-2 rounded-full border border-input bg-card py-3.5 active:bg-muted disabled:opacity-60"
			>
				{busy ? <ActivityIndicator size="small" color={colors.primary} /> : null}
				<Text className="text-sm font-bold text-foreground">E-posta ile giriş yap</Text>
			</Pressable>
		</View>
	);
}
