import { useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ARAMA_IZNI_METNI, ILETISIM_ONAY_SURUMU, PAZARLAMA_IZNI_METNI } from '@/lib/deneme';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';

export type ReportConsents = { raporIzni: boolean; aramaIzni: boolean; pazarlamaIzni: boolean };

export const NO_CONSENTS: ReportConsents = {
	raporIzni: false,
	aramaIzni: false,
	pazarlamaIzni: false,
};

/** The consents as the API stores them, with the version of the texts shown. */
export const consentPayload = (consents: ReportConsents) => ({
	...consents,
	onaySurumu: ILETISIM_ONAY_SURUMU,
});

function ConsentCheckbox({
	checked,
	onToggle,
	label,
	muted = false,
	children,
}: Readonly<{
	checked: boolean;
	onToggle: () => void;
	label: string;
	muted?: boolean;
	children: ReactNode;
}>) {
	const colors = useThemeColors();
	return (
		<Pressable
			accessibilityRole="checkbox"
			accessibilityLabel={label}
			accessibilityState={{ checked }}
			aria-checked={checked}
			onPress={onToggle}
			className="flex-row items-start gap-2.5"
		>
			<View
				className={cn(
					'mt-0.5 size-5 shrink-0 items-center justify-center rounded border-2',
					checked ? 'border-primary bg-primary' : 'border-input bg-card',
				)}
			>
				{checked ? <Check size={14} color={colors.primaryForeground} strokeWidth={3} /> : null}
			</View>
			<Text
				className={cn(
					'flex-1 text-sm leading-5',
					muted ? 'text-muted-foreground' : 'text-foreground',
				)}
			>
				{children}
			</Text>
		</Pressable>
	);
}

/**
 * The report forms' three boxes: the privacy notice (needed), the review call (optional) and
 * marketing (optional, kept apart and never pre-ticked).
 */
export function ReportConsentFields({
	value,
	onChange,
	subject,
}: Readonly<{
	value: ReportConsents;
	onChange: (next: ReportConsents) => void;
	/** Whose data it is: "Bilgilerimin" on the student's form, "Bilgilerin" on the parent's. */
	subject: 'Bilgilerimin' | 'Bilgilerin';
}>) {
	const router = useRouter();
	const toggle = (key: keyof ReportConsents) => onChange({ ...value, [key]: !value[key] });
	return (
		<>
			<ConsentCheckbox
				checked={value.raporIzni}
				onToggle={() => toggle('raporIzni')}
				label="Rapor ve değerlendirme için KVKK onayı"
			>
				<Text>
					{subject} rapor ve değerlendirme için işlenmesine ilişkin{' '}
					<Text
						className="text-primary underline"
						onPress={() => router.push('/gizlilik-politikasi')}
					>
						KVKK aydınlatma metnini
					</Text>{' '}
					okudum ve anladım.
				</Text>
			</ConsentCheckbox>
			<ConsentCheckbox
				checked={value.aramaIzni}
				onToggle={() => toggle('aramaIzni')}
				label="Raporu değerlendirmek için arama izni"
			>
				{ARAMA_IZNI_METNI}
			</ConsentCheckbox>
			<ConsentCheckbox
				checked={value.pazarlamaIzni}
				onToggle={() => toggle('pazarlamaIzni')}
				label="Özel ders önerileri ve kampanyalar için izin"
				muted
			>
				{PAZARLAMA_IZNI_METNI}
			</ConsentCheckbox>
		</>
	);
}
