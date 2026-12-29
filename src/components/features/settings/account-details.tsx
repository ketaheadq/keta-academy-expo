import { useState } from 'react';
import { Text, View } from 'react-native';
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
	changeEmail,
	isEmail,
	renameAccount,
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
	const saving = useSaving();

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
				<Fact label="Giriş yöntemi" value={account.sifreVar ? 'E-posta ve şifre' : 'Google'} />
				<Fact label="Üyelik tarihi" value={formatDateTR(account.createdAt, true)} />
			</View>
			<EmailChange
				account={account}
				jwt={jwt}
				onChanged={(next) => {
					setEmail(next);
					patchUser({ email: next });
				}}
			/>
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

/**
 * Moves the account to another e-mail address, with the current password as the proof. A Google
 * account keeps the address Google gives it: sign-in finds the account by that address.
 */
function EmailChange({
	account,
	jwt,
	onChanged,
}: Props & Readonly<{ onChanged: (email: string) => void }>) {
	const [open, setOpen] = useState(false);
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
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
	};
	const save = () => {
		if (!isEmail(email.trim())) return saving.refuse('Geçerli bir e-posta adresi yaz.');
		if (!password) return saving.refuse('Şifreni yaz.');
		void saving.run('E-posta adresin güncellendi.', async () => {
			onChanged(await changeEmail(jwt, email.trim(), password));
			close();
		});
	};

	if (!open) {
		return (
			<>
				<FormMessage text={saving.done} tone="success" />
				<FormButton
					outline
					label="E-postayı değiştir"
					onPress={() => {
						saving.clear();
						setOpen(true);
					}}
				/>
			</>
		);
	}
	return (
		<View className="gap-4 border-t border-border pt-4">
			<Field
				label="Yeni e-posta adresi"
				hint="Bundan sonra bu adresle giriş yaparsın. Doğrulama e-postası gönderilmez; adresi doğru yazdığından emin ol."
				value={email}
				onChangeText={setEmail}
				{...EMAIL_INPUT}
			/>
			<Field label="Şifren" value={password} onChangeText={setPassword} {...PASSWORD_INPUT} />
			<FormMessage text={saving.problem} />
			<FormButton label="E-postayı kaydet" onPress={save} busy={saving.busy} />
			<FormButton
				outline
				label="Vazgeç"
				disabled={saving.busy}
				onPress={() => {
					saving.clear();
					close();
				}}
			/>
		</View>
	);
}
