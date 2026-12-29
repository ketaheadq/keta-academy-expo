import { router, Stack, useLocalSearchParams } from 'expo-router';
import { BookOpen, User } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TutorContactButtons } from '@/components/features/tutoring/tutor-contact-buttons';
import { RichText } from '@/components/shared/rich-text';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { Image } from '@/components/ui/image';
import { useAsync } from '@/hooks/use-async';
import { getContactPage, getTutoringProfile, mediaUrl } from '@/lib/api';
import { useThemeColors } from '@/lib/theme';

function StatTile({ value, label }: Readonly<{ value: string; label: string }>) {
	return (
		<View className="flex-1 items-center rounded-full bg-primary/10 px-1 py-3">
			<Text className="text-lg font-bold text-primary">{value}</Text>
			<Text className="text-center text-xs text-muted-foreground">{label}</Text>
		</View>
	);
}

export default function TutorProfileScreen() {
	const { slug } = useLocalSearchParams<{ slug: string }>();
	const colors = useThemeColors();
	const insets = useSafeAreaInsets();

	const { data, loading, error, reload } = useAsync(async () => {
		const [tutor, contact] = await Promise.all([
			getTutoringProfile(slug),
			getContactPage().catch(() => null),
		]);
		return { tutor, contactPhone: contact?.phone ?? null };
	}, [slug]);

	const tutor = data?.tutor ?? null;
	const contactPhone = data?.contactPhone ?? null;
	const picture = mediaUrl(tutor?.profilePicture?.url);
	const expertise = (tutor?.experties ?? '')
		.split(',')
		.map((item) => item.trim())
		.filter(Boolean);

	let body: ReactNode;
	if (loading && !data) {
		body = <LoadingState />;
	} else if (error && !tutor) {
		body = <ErrorState message={error} onRetry={reload} />;
	} else if (!tutor) {
		body = (
			<EmptyState
				title="Öğretmen bulunamadı"
				actionLabel="Özel ders sayfasına dön"
				onAction={() => router.replace('/ozel-ders')}
			/>
		);
	} else {
		body = (
			<ScrollView className="flex-1" contentContainerStyle={{ padding: 16, gap: 16 }}>
				<View className="rounded-3xl border border-border bg-card p-5">
					<View className="flex-row items-center gap-4">
						{picture ? (
							<Image
								source={{ uri: picture }}
								className="size-24 rounded-full border-4 border-card bg-muted"
							/>
						) : (
							<View className="size-24 items-center justify-center rounded-full bg-muted">
								<User size={40} color={colors.mutedForeground} />
							</View>
						)}
						<View className="min-w-0 flex-1">
							<Text className="font-display text-xl tracking-tight text-foreground">
								{tutor.name}
							</Text>
							<Text className="mt-1 font-medium text-primary">{tutor.title}</Text>
						</View>
					</View>

					{(tutor.subjects ?? []).length > 0 ? (
						<View className="mt-3 flex-row flex-wrap gap-2">
							{tutor.subjects.map((subject) => (
								<View key={subject.slug} className="rounded-full bg-primary/10 px-3 py-1">
									<Text className="text-sm font-medium text-primary">{subject.title}</Text>
								</View>
							))}
						</View>
					) : null}

					<View className="mt-5 flex-row gap-2">
						<StatTile value={`${tutor.studentCount}`} label="Öğrenci" />
						<StatTile value={`${tutor.exprienceYears}`} label="Yıl deneyim" />
					</View>
				</View>

				<View className="rounded-3xl border border-border bg-card p-5">
					<View className="mb-4 flex-row items-center gap-2">
						<BookOpen size={20} color={colors.foreground} />
						<Text className="font-display text-lg tracking-tight text-foreground">Hakkında</Text>
					</View>
					{expertise.length > 0 ? (
						<View className="mb-4 flex-row flex-wrap gap-2">
							{expertise.map((item) => (
								<View key={item} className="rounded-full border border-border bg-card px-3 py-1">
									<Text className="text-sm text-muted-foreground">{item}</Text>
								</View>
							))}
						</View>
					) : null}
					<RichText blocks={tutor.content} />
				</View>

				<View className="rounded-3xl border border-border bg-card p-5">
					<Text className="font-display text-2xl tracking-tight text-foreground">
						₺{tutor.price}
						<Text className="text-base font-normal text-muted-foreground">/saat</Text>
					</Text>
					<Text className="mt-2 text-sm leading-relaxed text-muted-foreground">
						Ücretsiz deneme dersi, ders saatleri ve ödeme için {tutor.name} ile doğrudan iletişime
						geçin.
					</Text>
					{tutor.phone || contactPhone ? null : (
						<Text className="mt-4 text-sm text-muted-foreground">
							İletişim bilgisi yakında eklenecek.
						</Text>
					)}
				</View>
			</ScrollView>
		);
	}

	return (
		<View className="flex-1">
			<Stack.Screen options={{ title: tutor?.name ?? 'Özel Ders' }} />
			{body}
			{/* The price and the contact buttons stay in view while the profile is read. */}
			{tutor && (tutor.phone || contactPhone) ? (
				<View
					className="flex-row items-center gap-4 border-t border-border bg-card px-4 pt-3"
					style={{ paddingBottom: insets.bottom + 12 }}
				>
					<Text className="font-display text-lg tracking-tight text-foreground">
						₺{tutor.price}
						<Text className="text-xs font-normal text-muted-foreground">/saat</Text>
					</Text>
					<View className="flex-1">
						<TutorContactButtons tutor={tutor} fallbackPhone={contactPhone} compact />
					</View>
				</View>
			) : null}
		</View>
	);
}
