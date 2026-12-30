import { useRef, useState } from 'react';
import { View } from 'react-native';
import {
	EMAIL_INPUT,
	Field,
	type FieldRef,
	FormButton,
	FormMessage,
	NEW_PASSWORD_INPUT,
} from '@/components/shared/form';
import { isEmail, PASSWORD_MIN, sendEmailCode, USERNAME_MAX, usernameProblem } from '@/lib/account';
import { HESAP_METNI_SURUMU } from '@/lib/account-consent';
import { signUpWithEmail } from '@/lib/auth';
import { useAuthStore } from '@/stores/auth-store';

/** What is wrong with the form, or null. */
function formProblem(username: string, email: string, password: string): string | null {
	const invalidName = usernameProblem(username);
	if (invalidName) return invalidName;
	if (!isEmail(email.trim())) return 'Geçerli bir e-posta adresi yaz.';
	if (password.length < PASSWORD_MIN) return `Şifre en az ${PASSWORD_MIN} karakter olmalı.`;
	return null;
}

/** A new account's session and address, once a code has been e-mailed to that address. */
export type SentCode = { jwt: string; email: string };

/**
 * A new account with an e-mail address and a password. It is open right away; a code to verify
 * the address is e-mailed as well.
 */
export function EmailSignUp({
	requireConsent,
	onSignedUp,
}: Readonly<{
	/** Whether the account texts are accepted; shows what is missing when they are not. */
	requireConsent: () => Promise<boolean>;
	/** Null when the code could not be sent: the member can ask for one in the settings. */
	onSignedUp: (code: SentCode | null) => void;
}>) {
	const setAuth = useAuthStore((state) => state.setAuth);
	const [username, setUsername] = useState('');
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);
	const emailRef = useRef<FieldRef>(null);
	const passwordRef = useRef<FieldRef>(null);

	const submit = async () => {
		if (busy) return;
		const invalid = formProblem(username, email, password);
		setProblem(invalid);
		if (invalid) return;
		if (!(await requireConsent())) {
			setProblem('Önce yukarıdaki iki kutuyu işaretle.');
			return;
		}
		setBusy(true);
		const result = await signUpWithEmail({ username, email, password, onay: HESAP_METNI_SURUMU });
		if ('message' in result) {
			setBusy(false);
			setProblem(result.message);
			return;
		}
		const { jwt, user } = result;
		setAuth(jwt, user);
		const sent = await sendEmailCode(jwt).then(
			() => true,
			() => false,
		);
		setBusy(false);
		onSignedUp(sent ? { jwt, email: user.email } : null);
	};

	return (
		<View className="gap-4">
			<Field
				testID="sign-up-username"
				label="Kullanıcı adı"
				value={username}
				onChangeText={setUsername}
				maxLength={USERNAME_MAX}
				autoCapitalize="none"
				autoCorrect={false}
				autoComplete="username-new"
				textContentType="username"
				next={emailRef}
			/>
			<Field
				testID="sign-up-email"
				label="E-posta"
				value={email}
				ref={emailRef}
				onChangeText={setEmail}
				{...EMAIL_INPUT}
				next={passwordRef}
			/>
			<Field
				testID="sign-up-password"
				label="Şifre"
				hint={`En az ${PASSWORD_MIN} karakter.`}
				value={password}
				ref={passwordRef}
				onChangeText={setPassword}
				returnKeyType="go"
				onSubmitEditing={() => void submit()}
				{...NEW_PASSWORD_INPUT}
			/>
			<FormMessage text={problem} />
			<FormButton
				testID="sign-up-submit"
				outline
				label="E-posta ile kayıt ol"
				onPress={() => void submit()}
				busy={busy}
			/>
		</View>
	);
}
