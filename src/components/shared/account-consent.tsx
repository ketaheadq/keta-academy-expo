import { useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withSequence,
	withTiming,
} from 'react-native-reanimated';
import { HESAP_METNI_SURUMU, hasAccountConsent, saveAccountConsent } from '@/lib/account-consent';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';

/**
 * The two statements an account needs before Google creates it. Hizmet Şartları is a
 * contract, so it is accepted; the aydınlatma metni is only "read and understood" (KVKK
 * decision 2026/347). No açık rıza is asked.
 *
 * `remember`: skip the boxes on a device that already agreed (the login screen). A new
 * account (the sign-up screen) always asks.
 */
export function useAccountConsent({ remember = false }: { remember?: boolean } = {}) {
	const [remembered, setRemembered] = useState(false);
	const [sartlar, setSartlar] = useState(false);
	const [aydinlatma, setAydinlatma] = useState(false);
	const [attempts, setAttempts] = useState(0);

	useEffect(() => {
		if (remember) void hasAccountConsent().then(setRemembered);
	}, [remember]);

	const skip = remember && remembered;
	const given = skip || (sartlar && aydinlatma);

	/** Call before starting Google sign-in; false (and a visible hint) if a box is missing. */
	const require = async () => {
		if (given) {
			await saveAccountConsent();
			return true;
		}
		setAttempts((count) => count + 1);
		return false;
	};

	return { skip, given, require, sartlar, setSartlar, aydinlatma, setAydinlatma, attempts };
}

type AccountConsent = ReturnType<typeof useAccountConsent>;

export function AccountConsentFields({
	consent,
	note,
}: Readonly<{
	consent: AccountConsent;
	note?: string;
}>) {
	const router = useRouter();
	const colors = useThemeColors();
	const reduceMotion = useReducedMotion();
	const shake = useSharedValue(0);
	const showError = consent.attempts > 0 && !consent.given;

	useEffect(() => {
		if (!consent.attempts || reduceMotion) return;
		shake.value = withSequence(
			withTiming(-8, { duration: 60 }),
			withTiming(7, { duration: 70 }),
			withTiming(-5, { duration: 70 }),
			withTiming(3, { duration: 70 }),
			withTiming(0, { duration: 80 }),
		);
	}, [consent.attempts, reduceMotion, shake]);

	const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

	if (consent.skip) {
		return (
			<View className="mb-4 flex-row items-start gap-2">
				<Check size={14} color={colors.primary} style={{ marginTop: 2 }} />
				<Text className="flex-1 text-xs leading-5 text-muted-foreground">
					Bu cihazda Hizmet Şartları'nı kabul ettin ve aydınlatma metnini okudun (sürüm{' '}
					{HESAP_METNI_SURUMU}).
				</Text>
			</View>
		);
	}

	return (
		<Animated.View
			style={shakeStyle}
			className={cn(
				'mb-4 gap-3 rounded-2xl border p-4',
				showError ? 'border-destructive/60 bg-destructive/5' : 'border-border bg-background',
			)}
		>
			{note ? <Text className="text-xs leading-5 text-muted-foreground">{note}</Text> : null}
			<Pressable
				accessibilityRole="checkbox"
				accessibilityLabel="Hizmet Şartları'nı okudum ve kabul ediyorum"
				accessibilityState={{ checked: consent.sartlar }}
				aria-checked={consent.sartlar}
				onPress={() => consent.setSartlar((value) => !value)}
				className="flex-row items-start gap-2.5"
			>
				<CheckBox checked={consent.sartlar} invalid={showError && !consent.sartlar} />
				<Text className="flex-1 text-sm leading-5 text-foreground">
					<Text className="text-primary underline" onPress={() => router.push('/hizmet-sartlari')}>
						Hizmet Şartları
					</Text>
					'nı okudum ve kabul ediyorum.
				</Text>
			</Pressable>
			<Pressable
				accessibilityRole="checkbox"
				accessibilityLabel="Aydınlatma metnini okudum ve anladım"
				accessibilityState={{ checked: consent.aydinlatma }}
				aria-checked={consent.aydinlatma}
				onPress={() => consent.setAydinlatma((value) => !value)}
				className="flex-row items-start gap-2.5"
			>
				<CheckBox checked={consent.aydinlatma} invalid={showError && !consent.aydinlatma} />
				<Text className="flex-1 text-sm leading-5 text-foreground">
					Kişisel verilerimin nasıl işlendiğini anlatan{' '}
					<Text
						className="text-primary underline"
						onPress={() => router.push('/gizlilik-politikasi')}
					>
						aydınlatma metnini
					</Text>{' '}
					okudum ve anladım.
				</Text>
			</Pressable>
			{showError ? (
				<Text accessibilityRole="alert" className="text-xs font-medium text-destructive">
					Devam etmek için iki kutuyu da işaretle.
				</Text>
			) : null}
		</Animated.View>
	);
}

function CheckBox({ checked, invalid }: Readonly<{ checked: boolean; invalid: boolean }>) {
	const colors = useThemeColors();

	return (
		<View
			className={cn(
				'mt-0.5 size-5 shrink-0 items-center justify-center rounded border-2',
				checked ? 'border-primary bg-primary' : 'border-input bg-card',
				!checked && invalid && 'border-destructive',
			)}
		>
			{checked ? <Check size={14} color={colors.primaryForeground} strokeWidth={3} /> : null}
		</View>
	);
}
