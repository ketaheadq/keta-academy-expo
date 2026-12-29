import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { FORM_SCROLL } from '@/components/shared/form';
import { useAsync } from '@/hooks/use-async';
import { deleteAccount, getAccount } from '@/lib/account';
import { clearSavedReports } from '@/lib/saved-reports';
import { useThemeColors } from '@/lib/theme';
import { useAuthStore } from '@/stores/auth-store';

const FIELD = 'h-12 rounded-xl border border-input bg-background px-4 text-base text-foreground';

/** What the backend removes (frontend src/server/members.ts, deleteMember), in the member's words. */
const DELETED = [
	'Hesap bilgilerin: kullanıcı adın, e-posta adresin, sınıfın ve hedefin',
	'Derslerdeki ilerlemen ve quiz sonuçların',
	'Deneme sınavı sonuçların ve konu raporların',
	'İletişim formundan gönderdiğin mesajlar',
];

/** What the backend leaves: report requests, kept as the record of the consent to be called. */
const KEPT =
	'Rapor için ad ve telefon bıraktıysan o talep, izin kaydıyla birlikte en fazla 1 yıl daha saklanır.';

/**
 * Deletes the member's account from inside the app. The second step is the password, or for a
 * Google account (no password) the account's e-mail address typed out.
 */
export default function DeleteAccountScreen() {
	const router = useRouter();
	const colors = useThemeColors();
	const jwt = useAuthStore((state) => state.jwt);
	const signOut = useAuthStore((state) => state.signOut);
	const [proof, setProof] = useState('');
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);
	const [deleted, setDeleted] = useState(false);

	const { data: account, error } = useAsync(
		async () => (jwt && !deleted ? getAccount(jwt) : null),
		[jwt, deleted],
	);

	const emailTyped = proof.trim().toLowerCase() === account?.email.toLowerCase();
	const ready = account?.sifreVar ? proof.length > 0 : emailTyped;

	const remove = async () => {
		if (!jwt || !account || !ready || busy) return;
		setBusy(true);
		setProblem(null);
		const failure = await deleteAccount(
			jwt,
			account.sifreVar ? { password: proof } : { onay: proof },
		);
		if (failure) {
			setProblem(failure);
			setBusy(false);
			return;
		}
		setDeleted(true);
		// Nothing of the account stays on the device either.
		await clearSavedReports();
		await signOut();
	};

	let content: React.ReactNode;
	if (deleted) {
		content = (
			<View className="items-center gap-3 py-10">
				<Text className="text-center font-display text-2xl tracking-tight text-foreground">
					Hesabın silindi
				</Text>
				<Text className="text-center text-base leading-6 text-muted-foreground">
					Hesabın ve hesabındaki bilgiler kalıcı olarak silindi. Seni yeniden görmek isteriz.
				</Text>
				<Pressable
					onPress={() => router.replace('/')}
					accessibilityRole="button"
					className="mt-3 rounded-full bg-primary px-8 py-3.5 active:opacity-90"
				>
					<Text className="font-bold text-primary-foreground">Ana sayfaya dön</Text>
				</Pressable>
			</View>
		);
	} else if (!jwt) {
		content = (
			<Text className="text-base leading-6 text-muted-foreground">
				Hesabını silmek için önce giriş yap.
			</Text>
		);
	} else if (error) {
		content = (
			<Text accessibilityRole="alert" className="text-base leading-6 text-destructive">
				Hesap bilgilerin yüklenemedi. İnternet bağlantını kontrol edip tekrar dene.
			</Text>
		);
	} else if (!account) {
		content = <ActivityIndicator color={colors.primary} className="py-10" />;
	} else if (account.demo) {
		content = (
			<Text className="text-base leading-6 text-muted-foreground">Demo hesabı silinemez.</Text>
		);
	} else {
		const label = account.sifreVar
			? 'Onaylamak için şifreni yaz'
			: 'Onaylamak için hesabının e-posta adresini yaz';
		content = (
			<View className="gap-5">
				<View>
					<Text className="font-display text-2xl tracking-tight text-foreground">Hesabını sil</Text>
					<Text className="mt-2 text-base leading-6 text-muted-foreground">
						Hesabın ve hesabındaki bilgiler kalıcı olarak silinir. Bu işlem geri alınamaz.
					</Text>
				</View>
				<View className="gap-2 rounded-3xl border border-border bg-card p-4">
					<Text className="font-semibold text-foreground">Silinecekler:</Text>
					{DELETED.map((item) => (
						<Text key={item} className="text-sm leading-5 text-muted-foreground">
							• {item}
						</Text>
					))}
					<Text className="mt-1 text-sm leading-5 text-muted-foreground">{KEPT}</Text>
				</View>
				<View className="gap-1.5">
					<Text className="text-sm font-semibold text-foreground">{label}</Text>
					<TextInput
						testID="delete-account-proof"
						accessibilityLabel={label}
						value={proof}
						onChangeText={setProof}
						secureTextEntry={account.sifreVar}
						autoCapitalize="none"
						autoCorrect={false}
						keyboardType={account.sifreVar ? 'default' : 'email-address'}
						placeholder={account.sifreVar ? undefined : account.email}
						placeholderTextColor={colors.mutedForeground}
						selectionColor={colors.destructive}
						returnKeyType="done"
						className={FIELD}
					/>
				</View>
				{problem ? (
					<Text accessibilityRole="alert" className="text-sm text-destructive">
						{problem}
					</Text>
				) : null}
				<Pressable
					testID="delete-account-confirm"
					onPress={() => void remove()}
					disabled={!ready || busy}
					accessibilityRole="button"
					accessibilityState={{ busy, disabled: !ready || busy }}
					className="flex-row items-center justify-center gap-2 rounded-full bg-destructive py-3.5 active:opacity-90 disabled:opacity-50"
				>
					{busy ? <ActivityIndicator size="small" color="#ffffff" /> : null}
					<Text className="font-bold text-white">Hesabımı kalıcı olarak sil</Text>
				</Pressable>
				<Pressable
					onPress={() => router.back()}
					disabled={busy}
					accessibilityRole="button"
					className="items-center py-2 active:opacity-70"
				>
					<Text className="font-semibold text-muted-foreground">Vazgeç</Text>
				</Pressable>
			</View>
		);
	}

	return (
		<View className="flex-1">
			<Stack.Screen options={{ title: 'Hesabı Sil' }} />
			<ScrollView
				className="flex-1"
				{...FORM_SCROLL}
				contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
			>
				{content}
			</ScrollView>
		</View>
	);
}
