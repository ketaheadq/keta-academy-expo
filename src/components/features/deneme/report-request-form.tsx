import { useRouter } from 'expo-router';
import { CheckCircle2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import {
	consentPayload,
	NO_CONSENTS,
	ReportConsentFields,
} from '@/components/features/deneme/consent-checkbox';
import { RaporHazir } from '@/components/features/deneme/rapor-hazir';
import { trackDeneme } from '@/lib/analytics-events';
import {
	DenemeApiError,
	type DenemeDetail,
	requestReport,
	type SonucOzeti,
	type Yakinlik,
} from '@/lib/deneme';
import { saveReport } from '@/lib/saved-reports';
import { useThemeColors } from '@/lib/theme';
import { cn, toInternationalDigits } from '@/lib/utils';
import { useJWT } from '@/stores/auth-store';

const YAKINLIK_OPTIONS: { value: Yakinlik; label: string }[] = [
	{ value: 'Veli', label: 'Veli' },
	{ value: 'Ogrenci', label: 'Öğrenci' },
	{ value: 'Diger', label: 'Diğer' },
];

const INPUT_CLASS = 'rounded-lg border border-input bg-card px-3 py-2.5 text-base text-foreground';

/** Collects the phone number the report link is sent to, then shows the waiting/ready panel. */
export function ReportRequestForm({
	deneme,
	result,
	kaynak,
}: Readonly<{
	deneme: Pick<DenemeDetail, 'slug' | 'baslik'>;
	result: SonucOzeti;
	kaynak: string;
}>) {
	const router = useRouter();
	const colors = useThemeColors();
	const jwt = useJWT();
	const [adSoyad, setAdSoyad] = useState('');
	const [telefon, setTelefon] = useState('');
	const [yakinlik, setYakinlik] = useState<Yakinlik | null>(null);
	const [consents, setConsents] = useState(NO_CONSENTS);
	const [sending, setSending] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [raporKey, setRaporKey] = useState<string | null>(null);

	const submit = async () => {
		// Field-specific messages: the generic one left users guessing which box they missed.
		if (!adSoyad.trim()) {
			setError('Lütfen numara sahibinin adını ve soyadını yazın.');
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
		if (!yakinlik) {
			setError('Numaranın kime ait olduğunu seçin.');
			return;
		}
		setSending(true);
		setError(null);
		try {
			const response = await requestReport(
				result.sonucAnahtari,
				{
					adSoyad: adSoyad.trim(),
					telefon: telefon.trim(),
					yakinlik,
					...consentPayload(consents),
					kaynak,
				},
				jwt,
			);
			setRaporKey(response.raporAnahtari);
			trackDeneme('rapor_talebi', deneme.baslik, {
				yakinlik,
				arama_izni: consents.aramaIzni,
				pazarlama_izni: consents.pazarlamaIzni,
			});
			// Keep the link on this device so the home screen can show it again later.
			void saveReport({
				raporKey: response.raporAnahtari,
				denemeSlug: deneme.slug,
				denemeBaslik: deneme.baslik,
				net: result.net,
				soruSayisi: result.soruSayisi,
			});
		} catch (cause) {
			setError(
				cause instanceof DenemeApiError ? cause.message : 'Bağlantı sorunu, lütfen tekrar deneyin.',
			);
		} finally {
			setSending(false);
		}
	};

	if (raporKey) {
		return (
			<View className="rounded-2xl border border-success/30 bg-success/10 p-5">
				<CheckCircle2 size={32} color={colors.success} />
				<Text className="mt-2 mb-2 font-display text-lg tracking-tight text-foreground">
					Analiz raporun
				</Text>
				<RaporHazir raporKey={raporKey} denemeBaslik={deneme.baslik} />
				<Pressable
					onPress={() => router.push('/courses')}
					className="mt-4 self-start active:opacity-70"
				>
					<Text className="text-sm text-muted-foreground underline">Derslere göz at</Text>
				</Pressable>
			</View>
		);
	}

	return (
		<View className="rounded-3xl border border-border bg-card p-5 shadow-sm">
			<Text className="font-display text-lg tracking-tight text-foreground">
				Raporunu hazırlayalım
			</Text>
			<Text className="mt-1 text-sm text-muted-foreground">
				Rapor birkaç saniye içinde burada açılır. Numarayı, Çağlar Hoca sonucu sizinle
				değerlendirebilsin diye istiyoruz. E-posta istemiyoruz.
			</Text>

			<View className="mt-4 gap-4">
				<View>
					<Text className="mb-1 text-sm font-medium text-foreground">
						Numara sahibinin adı soyadı
					</Text>
					<TextInput
						value={adSoyad}
						onChangeText={setAdSoyad}
						accessibilityLabel="Numara sahibinin adı soyadı"
						autoComplete="name"
						className={INPUT_CLASS}
					/>
				</View>
				<View>
					<Text className="mb-1 text-sm font-medium text-foreground">Cep telefonu</Text>
					<TextInput
						value={telefon}
						onChangeText={setTelefon}
						accessibilityLabel="Cep telefonu"
						keyboardType="phone-pad"
						autoComplete="tel"
						placeholder="05xx xxx xx xx"
						placeholderTextColor={colors.mutedForeground}
						className={INPUT_CLASS}
					/>
				</View>
				<View>
					<Text className="mb-1 text-sm font-medium text-foreground">Numara kime ait?</Text>
					<View
						accessibilityRole="radiogroup"
						accessibilityLabel="Numara kime ait?"
						className="flex-row flex-wrap gap-2"
					>
						{YAKINLIK_OPTIONS.map((option) => {
							const selected = yakinlik === option.value;
							return (
								<Pressable
									key={option.value}
									accessibilityRole="radio"
									accessibilityState={{ checked: selected }}
									aria-checked={selected}
									onPress={() => setYakinlik(option.value)}
									className={cn(
										'rounded-full border px-4 py-1.5',
										selected
											? 'border-primary bg-primary'
											: 'border-input bg-card active:bg-primary/10',
									)}
								>
									<Text
										className={cn(
											'text-sm',
											selected ? 'font-semibold text-primary-foreground' : 'text-foreground',
										)}
									>
										{option.label}
									</Text>
								</Pressable>
							);
						})}
					</View>
				</View>

				<ReportConsentFields value={consents} onChange={setConsents} subject="Bilgilerimin" />

				{error ? <Text className="text-sm text-destructive">{error}</Text> : null}

				<Pressable
					onPress={() => void submit()}
					disabled={sending}
					className={cn(
						'items-center rounded-xl px-6 py-3.5',
						sending ? 'bg-muted' : 'bg-primary active:opacity-80',
					)}
				>
					<Text
						className={cn(
							'text-sm font-bold',
							sending ? 'text-muted-foreground' : 'text-primary-foreground',
						)}
					>
						{sending ? 'Hazırlanıyor...' : 'Raporumu hazırla'}
					</Text>
				</Pressable>
			</View>
		</View>
	);
}
