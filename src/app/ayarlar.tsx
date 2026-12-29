import { Stack, useRouter } from 'expo-router';
import { ChevronRight, Download, type LucideIcon, Smartphone, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { AccountDetails } from '@/components/features/settings/account-details';
import { PasswordForm } from '@/components/features/settings/password-form';
import { SettingsSection } from '@/components/features/settings/settings-section';
import { useSaving } from '@/components/features/settings/use-saving';
import { FilterChips } from '@/components/shared/filter-chips';
import { FormButton, FormMessage } from '@/components/shared/form';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { useAsync } from '@/hooks/use-async';
import { getAccount } from '@/lib/account';
import type { Hedef } from '@/lib/auth';
import { downloadFile } from '@/lib/download-file';
import { GRADES, HEDEFLER } from '@/lib/onboarding';
import { withAppReturn } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import { useAuthStore, useJWT, useUser } from '@/stores/auth-store';

/** The member's settings: account, grade and goal, password, their data, and deleting the account. */
export default function SettingsScreen() {
	const router = useRouter();
	const jwt = useJWT();
	const memberId = useUser()?.id;
	// Loaded once per member: a new password brings a new token, not another account.
	const {
		data: account,
		loading,
		error,
		reload,
	} = useAsync(async () => (jwt ? getAccount(jwt) : null), [memberId]);

	let content: React.ReactNode;
	if (!jwt) {
		content = (
			<View className="flex-1 justify-center">
				<EmptyState
					title="Önce giriş yap"
					description="Hesap ayarlarını görmek için hesabına giriş yapmalısın."
					actionLabel="Giriş yap"
					onAction={() => router.push(withAppReturn('/giris', '/ayarlar'))}
				/>
			</View>
		);
	} else if (loading) {
		content = <LoadingState label="Ayarların yükleniyor..." />;
	} else if (error || !account) {
		content = (
			<ErrorState
				message="Ayarların yüklenemedi. Bağlantını kontrol edip tekrar dene."
				onRetry={reload}
			/>
		);
	} else {
		content = (
			<KeyboardAvoidingView
				className="flex-1"
				behavior={Platform.OS === 'ios' ? 'padding' : undefined}
			>
				<ScrollView
					testID="settings-scroll"
					className="flex-1"
					keyboardShouldPersistTaps="handled"
					contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 16 }}
				>
					{account.demo ? (
						<Text className="rounded-2xl bg-secondary px-4 py-3 text-sm leading-5 text-secondary-foreground">
							Demo hesabındasın: kullanıcı adı, şifre ve hesap silme bu hesapta kapalı.
						</Text>
					) : null}
					<AccountDetails account={account} jwt={jwt} />
					<GradeAndGoal />
					<PasswordForm account={account} jwt={jwt} />
					<PrivacyAndData jwt={jwt} />
				</ScrollView>
			</KeyboardAvoidingView>
		);
	}
	return (
		<View className="flex-1">
			<Stack.Screen options={{ title: 'Ayarlar' }} />
			{content}
		</View>
	);
}

const GRADE_OPTIONS = GRADES.map((grade) => ({ value: String(grade), label: `${grade}. sınıf` }));
const GOAL_OPTIONS = HEDEFLER.map(({ value, title }) => ({ value, label: title }));

/** The grade and goal picked at sign-up: they decide which lessons and exams are shown first. */
function GradeAndGoal() {
	const user = useUser();
	const saveProfile = useAuthStore((state) => state.saveProfile);
	const [sinif, setSinif] = useState(user?.sinif ?? null);
	const [hedef, setHedef] = useState(user?.hedef ?? null);
	const saving = useSaving();
	const unchanged = sinif === (user?.sinif ?? null) && hedef === (user?.hedef ?? null);

	const save = () => {
		if (!sinif || !hedef) return;
		void saving.run('Sınıfın ve hedefin güncellendi.', () => saveProfile({ sinif, hedef }));
	};

	return (
		<SettingsSection
			title="Sınıf ve hedef"
			description="Dersleri ve deneme sınavlarını buna göre öne çıkarıyoruz."
		>
			<FilterChips
				label="Sınıf"
				options={GRADE_OPTIONS}
				value={sinif ? String(sinif) : ''}
				onChange={(value) => setSinif(Number(value))}
			/>
			<FilterChips
				label="Hedef"
				options={GOAL_OPTIONS}
				value={hedef ?? ''}
				onChange={(value) => setHedef(value as Hedef)}
			/>
			<FormMessage text={saving.problem} />
			<FormMessage text={saving.done} tone="success" />
			<FormButton
				label="Kaydet"
				onPress={save}
				busy={saving.busy}
				disabled={unchanged || !sinif || !hedef}
			/>
		</SettingsSection>
	);
}

/** A copy of the member's own data, what the app keeps on the phone, and deleting the account. */
function PrivacyAndData({ jwt }: Readonly<{ jwt: string }>) {
	const router = useRouter();
	const colors = useThemeColors();
	const saving = useSaving();
	return (
		<SettingsSection
			title="Gizlilik ve veriler"
			description="Hesap bilgilerin, ders ilerlemen, puanların, deneme sonuçların ve formlarda bıraktığın bilgiler tek bir JSON dosyasında."
		>
			<FormMessage text={saving.problem} />
			<FormButton
				outline
				label="Verilerimi indir"
				icon={<Download size={16} color={colors.foreground} />}
				busy={saving.busy}
				onPress={() =>
					void saving.run(null, () => downloadFile('hesap/veri', 'ketalearn-verilerim.json', jwt))
				}
			/>
			<View className="border-t border-border">
				<LinkRow
					icon={Smartphone}
					label="Cihazda saklananlar"
					onPress={() => router.push('/cihazda-saklananlar')}
				/>
				<LinkRow icon={Trash2} label="Hesabı sil" onPress={() => router.push('/hesabi-sil')} />
			</View>
		</SettingsSection>
	);
}

function LinkRow({
	icon: Icon,
	label,
	onPress,
}: Readonly<{ icon: LucideIcon; label: string; onPress: () => void }>) {
	const colors = useThemeColors();
	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="link"
			className="min-h-12 flex-row items-center gap-3 border-b border-border active:opacity-70"
		>
			<Icon size={18} color={colors.mutedForeground} />
			<Text className="flex-1 font-medium text-foreground">{label}</Text>
			<ChevronRight size={18} color={colors.mutedForeground} />
		</Pressable>
	);
}
