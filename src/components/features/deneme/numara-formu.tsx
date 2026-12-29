import { useRouter } from 'expo-router';
import { CheckCircle2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { ConsentCheckbox } from '@/components/features/deneme/consent-checkbox';
import { trackDeneme } from '@/lib/analytics-events';
import { addParentNumber, DenemeApiError, GORUSME_METNI, PAZARLAMA_IZNI_METNI } from '@/lib/deneme';
import { useThemeColors } from '@/lib/theme';
import { cn, toInternationalDigits } from '@/lib/utils';

/**
 * A parent's number, for a family that wants a call about the report. The report is open without
 * it. `onLater` adds the way out ("Sonra") on the result screen.
 */
export function NumaraFormu({
	raporKey,
	denemeBaslik,
	onLater,
}: Readonly<{ raporKey: string; denemeBaslik: string; onLater?: () => void }>) {
	const router = useRouter();
	const colors = useThemeColors();
	const [telefon, setTelefon] = useState('');
	const [raporIzni, setRaporIzni] = useState(false);
	const [pazarlamaIzni, setPazarlamaIzni] = useState(false);
	const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
	const [error, setError] = useState<string | null>(null);
	const sending = status === 'sending';

	const submit = async () => {
		// Field-specific messages: the generic one left users guessing which box they missed.
		if (!toInternationalDigits(telefon)) {
			setError('Lütfen geçerli bir cep telefonu numarası yazın (05xx xxx xx xx).');
			return;
		}
		if (!raporIzni) {
			setError('Devam etmek için aydınlatma metnini okuduğunu işaretle.');
			return;
		}
		setStatus('sending');
		setError(null);
		try {
			await addParentNumber(raporKey, {
				telefon: telefon.trim(),
				raporIzni,
				pazarlamaIzni,
				kaynak: 'mobil-uygulama',
			});
			trackDeneme('rapor_talebi', denemeBaslik, {
				yakinlik: 'Veli',
				pazarlama_izni: pazarlamaIzni,
			});
			setStatus('sent');
		} catch (cause) {
			setError(
				cause instanceof DenemeApiError ? cause.message : 'Bağlantı sorunu, lütfen tekrar deneyin.',
			);
			setStatus('idle');
		}
	};

	if (status === 'sent') {
		return (
			<View
				accessibilityLiveRegion="polite"
				className="rounded-2xl border border-success/30 bg-success/10 p-5"
			>
				<CheckCircle2 size={28} color={colors.success} />
				<Text className="mt-2 text-foreground">
					Teşekkürler. Çağlar Hoca velini arayıp raporu birlikte değerlendirecek.
				</Text>
			</View>
		);
	}

	return (
		<View className="gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm shadow-black/5">
			<View>
				<Text className="font-display text-lg tracking-tight text-foreground">
					Raporu velinle birlikte değerlendirelim mi?
				</Text>
				<Text className="mt-1 text-sm leading-5 text-muted-foreground">{GORUSME_METNI}</Text>
			</View>
			<View>
				<Text className="mb-1 text-sm font-medium text-foreground">Velinin cep telefonu</Text>
				{/* No autofill: the phone would offer the student's own number, the wrong one here. */}
				<TextInput
					testID="parent-phone"
					value={telefon}
					onChangeText={setTelefon}
					placeholder="05xx xxx xx xx"
					accessibilityLabel="Velinin cep telefonu"
					keyboardType="phone-pad"
					autoComplete="off"
					importantForAutofill="no"
					textContentType="none"
					placeholderTextColor={colors.mutedForeground}
					className="rounded-lg border border-input bg-card px-3 py-2.5 text-base text-foreground"
				/>
			</View>

			<ConsentCheckbox
				checked={raporIzni}
				onToggle={() => setRaporIzni((value) => !value)}
				label="KVKK aydınlatma metnini okudum ve anladım"
			>
				<Text>
					Numaranın bu görüşme için işlenmesine ilişkin{' '}
					<Text
						accessibilityRole="link"
						className="text-primary underline"
						onPress={() => router.push('/gizlilik-politikasi')}
					>
						KVKK aydınlatma metnini
					</Text>{' '}
					okudum ve anladım.
				</Text>
			</ConsentCheckbox>
			<ConsentCheckbox
				checked={pazarlamaIzni}
				onToggle={() => setPazarlamaIzni((value) => !value)}
				label="Özel ders önerileri ve kampanyalar için izin, isteğe bağlı"
				muted
			>
				{PAZARLAMA_IZNI_METNI}
			</ConsentCheckbox>

			{error ? <Text className="text-sm text-destructive">{error}</Text> : null}

			<View className="flex-row gap-3">
				<Pressable
					testID="parent-send"
					onPress={() => void submit()}
					disabled={sending}
					accessibilityRole="button"
					className={cn(
						'flex-1 items-center rounded-full px-6 py-3.5',
						sending ? 'bg-muted' : 'bg-primary active:bg-primary/90',
					)}
				>
					<Text
						className={cn(
							'text-sm font-bold',
							sending ? 'text-muted-foreground' : 'text-primary-foreground',
						)}
					>
						{sending ? 'Gönderiliyor...' : 'Velim aransın'}
					</Text>
				</Pressable>
				{onLater ? (
					<Pressable
						testID="parent-later"
						onPress={onLater}
						accessibilityRole="button"
						className="items-center rounded-full border border-input bg-card px-6 py-3.5 active:bg-muted"
					>
						<Text className="text-sm font-bold text-foreground">Sonra</Text>
					</Pressable>
				) : null}
			</View>
		</View>
	);
}
