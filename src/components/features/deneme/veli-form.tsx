import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import {
	consentPayload,
	NO_CONSENTS,
	ReportConsentFields,
} from '@/components/features/deneme/consent-checkbox';
import { trackDeneme } from '@/lib/analytics-events';
import { addParentNumber, DenemeApiError } from '@/lib/deneme';
import { useThemeColors } from '@/lib/theme';
import { cn, toInternationalDigits } from '@/lib/utils';

const INPUT_CLASS = 'rounded-lg border border-input bg-card px-3 py-2.5 text-base text-foreground';

/**
 * Adds a parent's number to an existing report so Çağlar Hoca can walk them through it. The
 * success panel is rendered by the parent screen via `onSuccess`; the form then hides itself.
 */
export function VeliForm({
	raporAnahtari,
	denemeBaslik,
	kaynak,
	onSuccess,
}: Readonly<{
	raporAnahtari: string;
	denemeBaslik: string;
	kaynak: string;
	onSuccess?: () => void;
}>) {
	const colors = useThemeColors();
	const [adSoyad, setAdSoyad] = useState('');
	const [telefon, setTelefon] = useState('');
	const [consents, setConsents] = useState(NO_CONSENTS);
	const [sending, setSending] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [sent, setSent] = useState(false);

	const submit = async () => {
		// Field-specific messages: the generic one left users guessing which box they missed.
		if (!adSoyad.trim()) {
			setError('Lütfen velinin adını ve soyadını yazın.');
			return;
		}
		if (!toInternationalDigits(telefon)) {
			setError('Lütfen geçerli bir cep telefonu numarası yazın (05xx xxx xx xx).');
			return;
		}
		if (!consents.raporIzni) {
			setError('Devam etmek için KVKK onayı gerekiyor.');
			return;
		}
		setSending(true);
		setError(null);
		try {
			await addParentNumber(raporAnahtari, {
				adSoyad: adSoyad.trim(),
				telefon: telefon.trim(),
				...consentPayload(consents),
				kaynak,
			});
			trackDeneme('rapor_talebi', denemeBaslik, {
				yakinlik: 'Veli',
				arama_izni: consents.aramaIzni,
				pazarlama_izni: consents.pazarlamaIzni,
				rapordan: true,
			});
			setSent(true);
			onSuccess?.();
		} catch (cause) {
			setError(
				cause instanceof DenemeApiError ? cause.message : 'Bağlantı sorunu, lütfen tekrar deneyin.',
			);
		} finally {
			setSending(false);
		}
	};

	if (sent) return null;

	return (
		<View className="gap-3 rounded-3xl border border-border bg-card p-5 shadow-sm">
			<TextInput
				value={adSoyad}
				onChangeText={setAdSoyad}
				placeholder="Velinin adı soyadı"
				accessibilityLabel="Velinin adı soyadı"
				autoComplete="name"
				placeholderTextColor={colors.mutedForeground}
				className={INPUT_CLASS}
			/>
			<TextInput
				value={telefon}
				onChangeText={setTelefon}
				placeholder="05xx xxx xx xx"
				accessibilityLabel="Velinin cep telefonu"
				keyboardType="phone-pad"
				autoComplete="tel"
				placeholderTextColor={colors.mutedForeground}
				className={INPUT_CLASS}
			/>

			<ReportConsentFields value={consents} onChange={setConsents} subject="Bilgilerin" />

			{error ? <Text className="text-sm text-destructive">{error}</Text> : null}

			<Pressable
				onPress={() => void submit()}
				disabled={sending}
				className={cn(
					'items-center rounded-xl px-6 py-3',
					sending ? 'bg-muted' : 'bg-primary active:opacity-80',
				)}
			>
				<Text
					className={cn(
						'text-sm font-bold',
						sending ? 'text-muted-foreground' : 'text-primary-foreground',
					)}
				>
					{sending ? 'Gönderiliyor...' : 'Veliye gönder'}
				</Text>
			</Pressable>
		</View>
	);
}
