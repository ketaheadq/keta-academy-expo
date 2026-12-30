import { useState } from 'react';
import { View } from 'react-native';
import { useSaving } from '@/components/features/settings/use-saving';
import { Field, FormButton, FormMessage } from '@/components/shared/form';
import { confirmEmailCode, EPOSTA_KODU_DAKIKA } from '@/lib/account';

const CODE_LENGTH = 6;

/**
 * Asks for the six-digit code that was e-mailed to `email`. The right code verifies the account's
 * address, or moves the account to `email` when that is a new one. `resend` asks for another code
 * and throws the API's refusal.
 */
export function EmailCode({
	jwt,
	email,
	resend,
	onConfirmed,
	onCancel,
	cancelLabel = 'Vazgeç',
}: Readonly<{
	jwt: string;
	email: string;
	resend: () => Promise<unknown>;
	/** Gets the address the account has now. */
	onConfirmed: (email: string) => void;
	onCancel: () => void;
	cancelLabel?: string;
}>) {
	const [code, setCode] = useState('');
	const checking = useSaving();
	const sending = useSaving();
	const complete = code.length === CODE_LENGTH;

	const confirm = () => {
		if (!complete || checking.busy) return;
		sending.clear();
		void checking.run(null, async () => onConfirmed(await confirmEmailCode(jwt, code)));
	};
	const sendAgain = () => {
		checking.clear();
		void sending.run('Yeni kodu gönderdik. Önceki kod artık geçmez.', async () => {
			await resend();
			setCode('');
		});
	};

	return (
		<View className="gap-4">
			<Field
				testID="email-code"
				label="Doğrulama kodu"
				hint={`${email} adresine ${CODE_LENGTH} haneli bir kod gönderdik. Kod ${EPOSTA_KODU_DAKIKA} dakika geçerli; gelmediyse spam klasörüne bak.`}
				value={code}
				// No maxLength: it would cut a code pasted with spaces before they are taken out.
				onChangeText={(text) => setCode(text.replace(/\D/g, '').slice(0, CODE_LENGTH))}
				keyboardType="number-pad"
				autoComplete="one-time-code"
				textContentType="oneTimeCode"
				onSubmitEditing={confirm}
				className="font-semibold tracking-[6px]"
			/>
			<FormMessage text={checking.problem ?? sending.problem} />
			<FormMessage text={sending.done} tone="success" />
			<FormButton
				testID="email-code-confirm"
				label="Doğrula"
				onPress={confirm}
				busy={checking.busy}
				disabled={!complete}
			/>
			<FormButton
				outline
				label="Kodu yeniden gönder"
				onPress={sendAgain}
				busy={sending.busy}
				disabled={checking.busy}
			/>
			<FormButton outline label={cancelLabel} onPress={onCancel} disabled={checking.busy} />
		</View>
	);
}
