import { useRef, useState } from 'react';
import { Text } from 'react-native';
import { SettingsSection } from '@/components/features/settings/settings-section';
import { useSaving } from '@/components/features/settings/use-saving';
import {
	Field,
	type FieldRef,
	FormButton,
	FormMessage,
	NEW_PASSWORD_INPUT,
	PASSWORD_INPUT,
} from '@/components/shared/form';
import { type AccountSummary, changePassword, PASSWORD_MIN } from '@/lib/account';
import { useAuthStore } from '@/stores/auth-store';

/** Changes the password of an account that has one; a Google account is told it has none. */
export function PasswordForm({ account, jwt }: Readonly<{ account: AccountSummary; jwt: string }>) {
	const setAuth = useAuthStore((state) => state.setAuth);
	const [current, setCurrent] = useState('');
	const [next, setNext] = useState('');
	const [again, setAgain] = useState('');
	const saving = useSaving();
	const nextRef = useRef<FieldRef>(null);
	const againRef = useRef<FieldRef>(null);

	if (!account.sifreVar) {
		return (
			<SettingsSection title="Şifre">
				<Text className="text-sm leading-5 text-muted-foreground">
					Hesabına Google ile giriş yapıyorsun, bu yüzden KetaLearn'de bir şifren yok.
				</Text>
			</SettingsSection>
		);
	}

	const save = () => {
		if (!current) return saving.refuse('Mevcut şifreni yaz.');
		if (next.length < PASSWORD_MIN) {
			return saving.refuse(`Yeni şifre en az ${PASSWORD_MIN} karakter olmalı.`);
		}
		if (next !== again) return saving.refuse('Yeni şifreler birbiriyle aynı değil.');
		void saving.run('Şifren değişti.', async () => {
			const session = await changePassword(jwt, current, next);
			setCurrent('');
			setNext('');
			setAgain('');
			setAuth(session.jwt, session.user);
		});
	};
	const editable = !account.demo;

	return (
		<SettingsSection title="Şifre">
			<Field
				label="Mevcut şifre"
				value={current}
				onChangeText={setCurrent}
				editable={editable}
				{...PASSWORD_INPUT}
				next={nextRef}
			/>
			<Field
				ref={nextRef}
				label="Yeni şifre"
				hint={`En az ${PASSWORD_MIN} karakter.`}
				value={next}
				onChangeText={setNext}
				editable={editable}
				{...NEW_PASSWORD_INPUT}
				next={againRef}
			/>
			<Field
				ref={againRef}
				label="Yeni şifre (tekrar)"
				value={again}
				onChangeText={setAgain}
				editable={editable}
				{...NEW_PASSWORD_INPUT}
				returnKeyType="done"
				onSubmitEditing={save}
			/>
			<FormMessage text={saving.problem} />
			<FormMessage text={saving.done} tone="success" />
			<FormButton
				label="Şifreyi değiştir"
				onPress={save}
				busy={saving.busy}
				disabled={account.demo}
			/>
		</SettingsSection>
	);
}
