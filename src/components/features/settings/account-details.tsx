import { useState } from 'react';
import { Text, View } from 'react-native';
import { EmailCode } from '@/components/features/settings/email-code';
import { SettingsSection } from '@/components/features/settings/settings-section';
import { useSaving } from '@/components/features/settings/use-saving';
import {
	EMAIL_INPUT,
	Field,
	FormButton,
	FormMessage,
	PASSWORD_INPUT,
} from '@/components/shared/form';
import {
	type AccountSummary,
	isEmail,
	renameAccount,
	requestEmailChange,
	sendEmailCode,
	USERNAME_MAX,
	usernameProblem,
} from '@/lib/account';
import { formatDateTR } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth-store';

type Props = Readonly<{ account: AccountSummary; jwt: string }>;

/** Username and e-mail address, with the sign-in method and the day the account was opened. */
export function AccountDetails({ account, jwt }: Props) {
	const patchUser = useAuthStore((state) => state.patchUser);
	const [saved, setSaved] = useState(account.username);
	const [username, setUsername] = useState(account.username);
	const [email, setEmail] = useState(account.email);
	const [verified, setVerified] = useState(account.epostaDogrulandi);
	/** What a confirmed code did; the form that asked for it is gone by then. */
	const [notice, setNotice] = useState<string | null>(null);
	const saving = useSaving();

	const confirmed = (next: string, message: string) => {
		setEmail(next);
		setVerified(true);
		setNotice(message);
		patchUser({ email: next });
	};

	const save = () => {
		const invalid = usernameProblem(username);
		if (invalid) return saving.refuse(invalid);
		void saving.run('Kullanıcı adın güncellendi.', async () => {
			const name = await renameAccount(jwt, username.trim());
			setSaved(name);
			setUsername(name);
			patchUser({ name });
		});
	};

	return (
		<SettingsSection title="Hesap bilgileri">
			<Field
				label="Kullanıcı adı"
				value={username}
				onChangeText={setUsername}
				maxLength={USERNAME_MAX}
				editable={!account.demo}
				autoCapitalize="none"
				autoCorrect={false}
				autoComplete="username"
			/>
			<FormMessage text={saving.problem} />
			<FormMessage text={saving.done} tone="success" />
			<FormButton
				label="Kaydet"
				onPress={save}
				busy={saving.busy}
				disabled={account.demo || username.trim() === saved}
			/>
			<View className="gap-3 border-t border-border pt-4">
				<Fact label="E-posta" value={email} />
				<Fact label="E-posta durumu" value={verified ? 'Doğrulandı' : 'Doğrulanmadı'} />
				<Fact label="Giriş yöntemi" value={account.sifreVar ? 'E-posta ve şifre' : 'Google'} />
				<Fact label="Üyelik tarihi" value={formatDateTR(account.createdAt, true)} />
			</View>
			{verified || account.demo ? null : (
				<EmailVerify
					email={email}
					jwt={jwt}
					onVerified={(next) => confirmed(next, 'E-posta adresin doğrulandı.')}
				/>
			)}
			<EmailChange
				account={account}
				jwt={jwt}
				onOpen={() => setNotice(null)}
				onChanged={(next) => confirmed(next, 'E-posta adresin güncellendi.')}
			/>
			{/* Below, where the form was: above, it would be off the screen once the form closes. */}
			<FormMessage text={notice} tone="success" />
		</SettingsSection>
	);
}

function Fact({ label, value }: Readonly<{ label: string; value: string }>) {
	return (
		<View className="flex-row flex-wrap justify-between gap-x-4">
			<Text className="text-sm text-muted-foreground">{label}</Text>
			<Text selectable className="text-sm font-semibold text-foreground">
				{value}
			</Text>
		</View>
	);
}

/** Verifies the account's own address with a code e-mailed to it. */
function EmailVerify({
	email,
	jwt,
	onVerified,
}: Readonly<{ email: string; jwt: string; onVerified: (email: string) => void }>) {
	const [sent, setSent] = useState(false);
	const saving = useSaving();
	return (
		<View className="gap-3 border-t border-border pt-4">
			<Text className="font-semibold text-foreground">E-posta adresini doğrula</Text>
			{sent ? (
				<EmailCode
					jwt={jwt}
					email={email}
					resend={() => sendEmailCode(jwt)}
					onConfirmed={onVerified}
					onCancel={() => setSent(false)}
				/>
			) : (
				<>
					<Text className="text-sm leading-5 text-muted-foreground">
						Adresine bir kod gönderelim; kodu girince hesabın bu adresin sahibine, yani sana ait
						olduğu kesinleşir.
					</Text>
					<FormMessage text={saving.problem} />
					<FormButton
						testID="email-verify-send"
						label="Doğrulama kodu gönder"
						busy={saving.busy}
						onPress={() =>
							void saving.run(null, async () => {
								await sendEmailCode(jwt);
								setSent(true);
							})
						}
					/>
				</>
			)}
		</View>
	);
}

/**
 * Moves the account to another e-mail address: the current password first, then the code sent to
 * the new address. A Google account keeps the address Google gives it: sign-in finds the account
 * by that address.
 */
function EmailChange({
	account,
	jwt,
	onOpen,
	onChanged,
}: Props & Readonly<{ onOpen: () => void; onChanged: (email: string) => void }>) {
	const [open, setOpen] = useState(false);
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	/** The new address a code has gone to; the account moves once the code is confirmed. */
	const [pending, setPending] = useState<string | null>(null);
	const saving = useSaving();

	if (!account.sifreVar) {
		return (
			<Text className="text-sm leading-5 text-muted-foreground">
				E-posta adresin Google hesabından geliyor, bu yüzden buradan değiştirilemez.
			</Text>
		);
	}
	if (account.demo) return null;

	const close = () => {
		setOpen(false);
		setEmail('');
		setPassword('');
		setPending(null);
		saving.clear();
	};
	const save = () => {
		if (!isEmail(email.trim())) return saving.refuse('Geçerli bir e-posta adresi yaz.');
		if (!password) return saving.refuse('Şifreni yaz.');
		void saving.run(null, async () => {
			setPending(await requestEmailChange(jwt, email.trim(), password));
		});
	};

	if (!open) {
		return (
			<FormButton
				outline
				label="E-postayı değiştir"
				onPress={() => {
					onOpen();
					setOpen(true);
				}}
			/>
		);
	}
	if (pending) {
		return (
			<View className="border-t border-border pt-4">
				<EmailCode
					jwt={jwt}
					email={pending}
					resend={() => requestEmailChange(jwt, pending, password)}
					onConfirmed={(next) => {
						onChanged(next);
						close();
					}}
					onCancel={close}
				/>
			</View>
		);
	}
	return (
		<View className="gap-4 border-t border-border pt-4">
			<Field
				label="Yeni e-posta adresi"
				hint="Bu adrese bir doğrulama kodu göndeririz. Kodu girince hesabın bu adrese taşınır ve bundan sonra onunla giriş yaparsın."
				testID="email-change-address"
				value={email}
				onChangeText={setEmail}
				{...EMAIL_INPUT}
			/>
			<Field
				testID="email-change-password"
				label="Şifren"
				value={password}
				onChangeText={setPassword}
				{...PASSWORD_INPUT}
			/>
			<FormMessage text={saving.problem} />
			<FormButton testID="email-change-send" label="Kod gönder" onPress={save} busy={saving.busy} />
			<FormButton outline label="Vazgeç" disabled={saving.busy} onPress={close} />
		</View>
	);
}
