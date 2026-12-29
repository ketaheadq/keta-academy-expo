import Constants from 'expo-constants';
import { type Href, useRouter } from 'expo-router';
import { useScrollToTop } from 'expo-router/react-navigation';
import type { LucideIcon } from 'lucide-react-native';
import {
	BookOpen,
	Calculator,
	Check,
	ChevronRight,
	FileText,
	GraduationCap,
	HelpCircle,
	LogOut,
	Mail,
	Monitor,
	Moon,
	NotebookPen,
	PencilLine,
	Settings,
	ShieldCheck,
	Smartphone,
	Sun,
	Trash2,
	User,
	Users,
} from 'lucide-react-native';
import { type ComponentRef, useRef } from 'react';
import {
	ActivityIndicator,
	Alert,
	Platform,
	Pressable,
	ScrollView,
	Text,
	View,
} from 'react-native';
import { PuanRozeti } from '@/components/features/puan/puan-rozeti';
import { BrandMark } from '@/components/shared/brand-mark';
import { Console } from '@/components/shared/fx';
import { Reveal } from '@/components/shared/motion';
import { HESAP_METNI_SURUMU, hasAccountConsent } from '@/lib/account-consent';
import { selectionFeedback } from '@/lib/haptics';
import { appHref, openExternalUrl } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth-store';
import { type ThemePreference, useThemeStore } from '@/stores/theme-store';

type MenuEntry = { icon: LucideIcon; label: string; href: Href };

const LEARNING: MenuEntry[] = [
	{ icon: GraduationCap, label: 'Derslerim', href: '/derslerim' },
	{ icon: NotebookPen, label: 'Deneme Sınavları', href: '/deneme-sinavlari' },
	{ icon: PencilLine, label: 'Yazılı Soruları', href: appHref('/yazili-sorulari') },
	{ icon: Calculator, label: 'Hesaplama Araçları', href: appHref('/hesaplama') },
	{ icon: Users, label: 'Özel Ders', href: '/ozel-ders' },
	{ icon: BookOpen, label: 'Tüm Sayfalar', href: '/sayfalar' },
];

const SUPPORT: MenuEntry[] = [
	{ icon: HelpCircle, label: 'Sıkça Sorulan Sorular', href: '/sikca-sorulan-sorular' },
	{ icon: Mail, label: 'İletişim', href: '/iletisim' },
];

const LEGAL: MenuEntry[] = [
	{ icon: ShieldCheck, label: 'Gizlilik Politikası', href: '/gizlilik-politikasi' },
	{ icon: FileText, label: 'Hizmet Şartları', href: '/hizmet-sartlari' },
	{ icon: Smartphone, label: 'Cihazda Saklananlar', href: '/cihazda-saklananlar' },
];

/** Shown to a signed-in member only. */
const ACCOUNT: MenuEntry[] = [
	{ icon: Settings, label: 'Ayarlar', href: appHref('/ayarlar') },
	{ icon: Trash2, label: 'Hesabı Sil', href: appHref('/hesabi-sil') },
];

const SOCIAL = [
	{ label: 'Instagram', url: 'https://www.instagram.com/ketalearn' },
	{ label: 'YouTube', url: 'https://youtube.com/@ketalearn' },
];

const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

const THEME_OPTIONS: { value: ThemePreference; label: string; icon: LucideIcon }[] = [
	{ value: 'system', label: 'Sistem', icon: Monitor },
	{ value: 'light', label: 'Açık', icon: Sun },
	{ value: 'dark', label: 'Koyu', icon: Moon },
];

export default function ProfileScreen() {
	const router = useRouter();
	const colors = useThemeColors();
	const user = useAuthStore((state) => state.user);
	const signInWithGoogle = useAuthStore((state) => state.signInWithGoogle);
	const signOut = useAuthStore((state) => state.signOut);
	const isLoading = useAuthStore((state) => state.isLoading);
	const error = useAuthStore((state) => state.error);
	const preference = useThemeStore((state) => state.preference);
	const setPreference = useThemeStore((state) => state.setPreference);
	const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
	// Tapping the active tab again scrolls back to the top.
	useScrollToTop(scrollRef);

	/** Signing out is asked once more; web has no native alert, so it signs out directly. */
	const confirmSignOut = () => {
		if (Platform.OS === 'web') {
			void signOut();
			return;
		}
		Alert.alert('Çıkış yapılsın mı?', 'İlerlemen hesabında saklanır; tekrar giriş yapabilirsin.', [
			{ text: 'Vazgeç', style: 'cancel' },
			{ text: 'Çıkış yap', style: 'destructive', onPress: () => void signOut() },
		]);
	};

	return (
		<ScrollView
			ref={scrollRef}
			testID="profile-scroll"
			className="flex-1"
			contentContainerStyle={{ paddingBottom: 40 }}
		>
			<Reveal>
				<Console className="mx-4 mt-4" contentClassName="items-center px-6 py-8">
					<View className="mb-4 size-24 items-center justify-center rounded-[28px] bg-violet">
						<User size={44} color="#ffffff" />
					</View>
					<Text className="text-center font-display-bold text-xl tracking-tight text-bone">
						{user?.name ?? 'Hoş Geldiniz'}
					</Text>
					{user?.email ? (
						<Text className="mt-1 text-center text-sm text-bone/65">{user.email}</Text>
					) : null}
					{user ? null : (
						<Text className="mt-2 text-center text-sm leading-relaxed text-bone/65">
							Giriş yap; ilerlemen kaydedilsin, kaldığın yerden devam et.
						</Text>
					)}

					{user ? <PuanRozeti /> : null}

					{user ? (
						<Pressable
							onPress={confirmSignOut}
							accessibilityRole="button"
							className="mt-6 flex-row items-center gap-2 rounded-full bg-destructive/10 px-8 py-3 active:bg-destructive/20"
						>
							<LogOut size={18} color={colors.destructive} />
							<Text className="font-bold text-destructive">Çıkış Yap</Text>
						</Pressable>
					) : (
						<View className="mt-6 w-full items-center gap-3">
							{error ? (
								<Text accessibilityRole="alert" className="text-center text-sm text-destructive">
									{error}
								</Text>
							) : null}
							<Pressable
								onPress={async () => {
									// The account texts are asked on the sign-in screen; a device that
									// already agreed goes straight to Google.
									if (await hasAccountConsent()) {
										void signInWithGoogle(undefined, HESAP_METNI_SURUMU);
									} else {
										router.push('/giris');
									}
								}}
								disabled={isLoading}
								accessibilityRole="button"
								accessibilityState={{ busy: isLoading, disabled: isLoading }}
								className="h-13 w-full items-center justify-center rounded-xl bg-violet px-8 active:opacity-90"
							>
								{isLoading ? (
									<ActivityIndicator size="small" color="#ffffff" />
								) : (
									<Text className="font-bold text-white">Google ile giriş yap</Text>
								)}
							</Pressable>
							<View className="flex-row gap-3">
								<Pressable
									onPress={() => router.push('/giris')}
									accessibilityRole="button"
									className="rounded-xl border border-bone/15 bg-bone/5 px-5 py-2.5 active:bg-bone/10"
								>
									<Text className="text-sm font-bold text-bone">Giriş yap</Text>
								</Pressable>
								<Pressable
									onPress={() => router.push('/kayit-ol')}
									accessibilityRole="button"
									className="rounded-xl border border-bone/15 bg-bone/5 px-5 py-2.5 active:bg-bone/10"
								>
									<Text className="text-sm font-bold text-bone">Üye ol</Text>
								</Pressable>
							</View>
						</View>
					)}
				</Console>
			</Reveal>

			<Reveal delay={80}>
				<View className="mx-4 mt-6 gap-3 rounded-3xl border border-border bg-card p-4">
					<View>
						<Text className="font-display text-base tracking-tight text-foreground">Görünüm</Text>
						<Text className="mt-1 text-sm text-muted-foreground">
							Gözünüze en rahat gelen temayı seçin.
						</Text>
					</View>
					<View
						accessibilityRole="radiogroup"
						accessibilityLabel="Görünüm"
						className="flex-row gap-2"
					>
						{THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
							const selected = preference === value;
							return (
								<Pressable
									key={value}
									accessibilityRole="radio"
									accessibilityState={{ checked: selected }}
									aria-checked={selected}
									onPress={() => {
										if (!selected) selectionFeedback();
										setPreference(value);
									}}
									accessibilityLabel={label}
									className={cn(
										'flex-1 items-center gap-1.5 rounded-xl border px-2 py-3',
										selected
											? 'border-primary bg-primary/10'
											: 'border-input bg-background active:bg-muted',
									)}
								>
									<Icon size={19} color={selected ? colors.primary : colors.mutedForeground} />
									<Text
										className={cn(
											'text-xs font-semibold',
											selected ? 'text-primary' : 'text-muted-foreground',
										)}
									>
										{label}
									</Text>
									{selected ? <Check size={12} color={colors.primary} /> : null}
								</Pressable>
							);
						})}
					</View>
				</View>
			</Reveal>

			{user ? <MenuSection entries={ACCOUNT} onNavigate={router.push} delay={110} /> : null}
			<MenuSection entries={LEARNING} onNavigate={router.push} delay={140} />
			<MenuSection entries={SUPPORT} onNavigate={router.push} delay={200} />
			<MenuSection entries={LEGAL} onNavigate={router.push} delay={260} />

			<View className="mt-8 mb-4 items-center gap-4 px-8">
				<View className="flex-row gap-6">
					{SOCIAL.map((account) => (
						<Pressable
							key={account.label}
							onPress={() => openExternalUrl(account.url)}
							accessibilityRole="link"
							accessibilityLabel={`KetaLearn ${account.label} hesabı`}
							hitSlop={10}
							className="active:opacity-70"
						>
							<Text className="text-sm font-semibold text-primary">{account.label}</Text>
						</Pressable>
					))}
				</View>
				<Text className="text-center text-xs leading-relaxed text-muted-foreground">
					KetaLearn ücretsizdir; sitede hiçbir şey için ödeme alınmaz. Özel dersi, sitede listelenen
					bağımsız öğretmenler kendi ücretleriyle verir.
				</Text>
				<View className="flex-row items-center gap-2">
					<BrandMark size={28} />
					<Text className="text-xs text-muted-foreground">KetaLearn v{APP_VERSION}</Text>
				</View>
			</View>
		</ScrollView>
	);
}

function MenuSection({
	entries,
	onNavigate,
	delay,
}: Readonly<{
	entries: MenuEntry[];
	onNavigate: (href: Href) => void;
	delay: number;
}>) {
	const colors = useThemeColors();
	return (
		<Reveal delay={delay}>
			<View className="mx-4 mt-6 overflow-hidden rounded-3xl border border-border bg-card">
				{entries.map((entry, index) => (
					<ProfileItem
						key={entry.label}
						icon={<entry.icon size={20} color={colors.mutedForeground} />}
						label={entry.label}
						last={index === entries.length - 1}
						onPress={() => onNavigate(entry.href)}
					/>
				))}
			</View>
		</Reveal>
	);
}

function ProfileItem({
	icon,
	label,
	last = false,
	onPress,
}: Readonly<{
	icon: React.ReactNode;
	label: string;
	last?: boolean;
	onPress?: () => void;
}>) {
	const colors = useThemeColors();
	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel={label}
			className={cn(
				'min-h-14 flex-row items-center px-4 py-3.5 active:bg-muted',
				!last && 'border-b border-border',
			)}
		>
			<View className="mr-3">{icon}</View>
			<Text className="flex-1 font-medium text-foreground">{label}</Text>
			<ChevronRight size={18} color={colors.mutedForeground} />
		</Pressable>
	);
}
