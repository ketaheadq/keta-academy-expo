import { useRouter } from 'expo-router';
import { ArrowRight, Clock, GraduationCap, MessageCircle } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { Image } from '@/components/ui/image';
import { useAsync } from '@/hooks/use-async';
import { trackDeneme } from '@/lib/analytics-events';
import { getContactPage, getTutoringProfile, mediaUrl, tutorPath } from '@/lib/api';
import { openExternalUrl } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import { formatNumberTR, whatsappUrl } from '@/lib/utils';

/** Who goes through the reports with families (frontend/src/server/deneme/config.ts, raporOgretmeniSlug). */
const RAPOR_OGRETMENI = 'caglar-hoca';

async function getRaporOgretmeni() {
	const tutor = await getTutoringProfile(RAPOR_OGRETMENI);
	if (!tutor) return null;
	const phone = tutor.phone || (await getContactPage().catch(() => null))?.phone;
	return phone ? { tutor, phone } : null;
}

/**
 * The step after the report: a free 15-minute call to go through the weak topics, offered next
 * to who makes the call. Without that teacher's profile it leads to all the teachers.
 */
export function RaporOgretmeni({ denemeBaslik }: Readonly<{ denemeBaslik: string }>) {
	const router = useRouter();
	const colors = useThemeColors();
	const { data, loading } = useAsync(getRaporOgretmeni);

	if (loading) return null;
	if (!data) return <TumOgretmenler />;

	const { tutor, phone } = data;
	const { name } = tutor;
	const photo = mediaUrl(tutor.profilePicture?.url);
	const facts = [
		tutor.exprienceYears ? `${tutor.exprienceYears} yıl deneyim` : null,
		tutor.studentCount ? `${formatNumberTR(tutor.studentCount)}+ öğrenci` : null,
		tutor.experties,
	].filter(Boolean);
	const whatsapp = whatsappUrl(
		phone,
		`Merhaba ${name}, KetaLearn'de "${denemeBaslik}" raporumu aldım. Eksik konuları 15 dakikalık ücretsiz görüşmede birlikte değerlendirmek istiyorum. Hangi gün ve saat uygun?`,
	);

	return (
		<View className="mt-3 rounded-2xl border border-primary/25 bg-card p-5">
			<View className="flex-row items-center gap-1.5">
				<Clock size={14} color={colors.primary} />
				<Text className="text-xs font-semibold text-primary">Ücretsiz · 15 dakika</Text>
			</View>
			<Text className="mt-2 font-display text-lg tracking-tight text-foreground">
				Raporu {name} ile birlikte değerlendirin
			</Text>
			<Text className="mt-1 text-sm leading-5 text-muted-foreground">
				Eksik çıkan konuları ve nereden başlamanız gerektiğini 15 dakikalık ücretsiz bir görüşmede
				konuşalım; raporu birlikte okuyup bir çalışma sırası çıkaralım.
			</Text>
			<View className="mt-4 flex-row items-center gap-4">
				{photo ? (
					<Image
						source={{ uri: photo }}
						accessibilityLabel={name}
						className="size-16 rounded-2xl bg-muted"
					/>
				) : null}
				<View className="flex-1">
					<Text className="font-semibold text-foreground">{name}</Text>
					{tutor.title ? (
						<Text className="text-sm text-muted-foreground">{tutor.title}</Text>
					) : null}
					{facts.length ? (
						<Text className="mt-1 text-xs leading-5 text-muted-foreground">
							{facts.join(' · ')}
						</Text>
					) : null}
				</View>
			</View>
			<View className="mt-5 gap-2">
				{whatsapp ? (
					<Pressable
						testID="report-call"
						onPress={() => {
							trackDeneme('rapor_gorusme_tiklama', denemeBaslik);
							openExternalUrl(whatsapp);
						}}
						accessibilityRole="link"
						className="flex-row items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 active:bg-primary/90"
					>
						<MessageCircle size={18} color={colors.primaryForeground} />
						<Text className="text-sm font-bold text-primary-foreground">
							15 dk ücretsiz görüşme planla
						</Text>
					</Pressable>
				) : null}
				<Pressable
					onPress={() => router.push(tutorPath(tutor))}
					accessibilityRole="link"
					className="flex-row items-center justify-center gap-2 rounded-full border border-input bg-card px-6 py-3.5 active:bg-muted"
				>
					<Text className="text-sm font-bold text-foreground">Profili gör</Text>
					<ArrowRight size={16} color={colors.foreground} />
				</Pressable>
			</View>
			<Text className="mt-3 text-xs leading-5 text-muted-foreground">
				Başka bir öğretmenle çalışmak isterseniz{' '}
				<Text className="underline" onPress={() => router.push('/ozel-ders')}>
					tüm öğretmenleri
				</Text>{' '}
				inceleyebilirsiniz.
			</Text>
		</View>
	);
}

function TumOgretmenler() {
	const router = useRouter();
	const colors = useThemeColors();
	return (
		<View className="mt-3 gap-4 rounded-2xl border border-border bg-card p-5">
			<View className="flex-row gap-3">
				<View className="size-11 items-center justify-center rounded-2xl bg-primary/10">
					<GraduationCap size={20} color={colors.primary} />
				</View>
				<View className="flex-1">
					<Text className="font-semibold text-foreground">
						Eksik konuları birebir çalışmak ister misin?
					</Text>
					<Text className="mt-1 text-sm leading-5 text-muted-foreground">
						Raporundaki konularda ders veren öğretmenleri tanı, WhatsApp'tan yaz.
					</Text>
				</View>
			</View>
			<Pressable
				onPress={() => router.push('/ozel-ders')}
				accessibilityRole="link"
				className="flex-row items-center justify-center gap-2 rounded-full border border-input bg-card px-5 py-3 active:bg-muted"
			>
				<Text className="text-sm font-semibold text-foreground">Öğretmenleri gör</Text>
				<ArrowRight size={16} color={colors.foreground} />
			</Pressable>
		</View>
	);
}
