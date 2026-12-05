import { Stack, useRouter } from 'expo-router';
import {
	ArrowDown,
	ArrowRight,
	Award,
	CalendarCheck,
	Gift,
	Search,
	Users,
} from 'lucide-react-native';
import { type ComponentRef, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { TutorCard } from '@/components/features/tutoring/tutor-card';
import { EmptyState, ErrorState, LoadingState, PageTitle } from '@/components/shared/states';
import { useAsync } from '@/hooks/use-async';
import {
	EMPTY_RATING,
	getContactPage,
	getTutoringProfiles,
	getTutorRatingSummaries,
	type StrapiTutoringProfile,
	type TutorRatingSummary,
	tutorPath,
} from '@/lib/strapi';
import { useThemeColors } from '@/lib/theme';
import { cn, normalizeTurkish } from '@/lib/utils';

/** What private lessons include; the same four boxes as the web page. */
const HIGHLIGHTS = [
	{
		icon: Users,
		title: 'Birebir ders',
		text: 'Ders yalnızca sizinle; takıldığınız yeri hemen sorarsınız.',
	},
	{
		icon: Award,
		title: 'Uzman öğretmenler',
		text: 'Profillerde branş, verdiği dersler ve öğrenci yorumları.',
	},
	{
		icon: CalendarCheck,
		title: 'Kişisel program',
		text: 'Seviyenize ve hedefinize göre size özel çalışma planı.',
	},
	{
		icon: Gift,
		title: 'Ücretsiz deneme dersi',
		text: 'İlk ders ücretsiz; devam etmeye sonra karar verirsiniz.',
	},
];

const SORT_OPTIONS = [
	{ id: 'rating', label: 'Puana göre' },
	{ id: 'price', label: 'Fiyata göre' },
	{ id: 'experience', label: 'Deneyime göre' },
] as const;

type SortBy = (typeof SORT_OPTIONS)[number]['id'];

const STEPS = [
	{
		title: 'Öğretmeni seç',
		description:
			'Öğretmen profillerini, verdiği dersleri ve öğrenci değerlendirmelerini inceleyin.',
	},
	{
		title: "WhatsApp'tan yaz",
		description: "Öğretmene WhatsApp'tan yazın ya da arayın; hedefinizi ve uygun saatleri konuşun.",
	},
	{
		title: 'Deneme dersiyle başla',
		description: 'Ücretsiz deneme dersinde seviyenizi belirleyin, size özel programla devam edin.',
	},
];

// Stable identity so the memoised lists below don't recompute on every render while loading.
const NO_TUTORS: StrapiTutoringProfile[] = [];

export default function TutoringListScreen() {
	const router = useRouter();
	const colors = useThemeColors();
	const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
	const tutorSectionY = useRef(0);
	const stepsSectionY = useRef(0);

	const [searchQuery, setSearchQuery] = useState('');
	const [selectedSubject, setSelectedSubject] = useState('all');
	const [sortBy, setSortBy] = useState<SortBy>('rating');

	const { data, loading, error, reload } = useAsync(async () => {
		const [tutors, ratings, contact] = await Promise.all([
			getTutoringProfiles(),
			getTutorRatingSummaries(),
			getContactPage().catch(() => null),
		]);
		return { tutors, ratings, fallbackPhone: contact?.phone || '05451304287' };
	}, []);

	const tutors = data?.tutors ?? NO_TUTORS;
	const ratings = data?.ratings;
	const fallbackPhone = data?.fallbackPhone ?? null;

	const ratingOf = (tutor: StrapiTutoringProfile): TutorRatingSummary =>
		ratings?.[tutor.documentId] ?? EMPTY_RATING;

	const subjectFilters = useMemo(() => {
		const acc: { id: string; name: string; count: number }[] = [];
		tutors.forEach((tutor) => {
			(tutor.subjects ?? []).forEach((subject) => {
				const existing = acc.find((s) => s.id === subject.slug);
				if (existing) existing.count++;
				else acc.push({ id: subject.slug, name: subject.title, count: 1 });
			});
		});
		return [{ id: 'all', name: 'Tüm Dersler', count: tutors.length }, ...acc];
	}, [tutors]);

	const filteredTutors = useMemo(() => {
		const rating = (tutor: StrapiTutoringProfile): TutorRatingSummary =>
			ratings?.[tutor.documentId] ?? EMPTY_RATING;
		const query = normalizeTurkish(searchQuery.trim());
		return tutors
			.filter((tutor) => {
				const matchesSubject =
					selectedSubject === 'all' ||
					(tutor.subjects ?? []).some((subject) => subject.slug === selectedSubject);
				const matchesSearch =
					!query ||
					normalizeTurkish(tutor.name).includes(query) ||
					normalizeTurkish(tutor.title).includes(query) ||
					normalizeTurkish(tutor.experties ?? '').includes(query);
				return matchesSubject && matchesSearch;
			})
			.sort((a, b) => {
				switch (sortBy) {
					case 'price':
						return a.price - b.price;
					case 'experience':
						return b.exprienceYears - a.exprienceYears;
					default:
						return rating(b).average - rating(a).average || rating(b).count - rating(a).count;
				}
			});
	}, [tutors, searchQuery, selectedSubject, sortBy, ratings]);

	const scrollToTutors = () =>
		scrollRef.current?.scrollTo({ y: tutorSectionY.current, animated: true });
	const scrollToSteps = () =>
		scrollRef.current?.scrollTo({ y: stepsSectionY.current, animated: true });

	const clearFilters = () => {
		setSearchQuery('');
		setSelectedSubject('all');
	};

	return (
		<View className="flex-1">
			<Stack.Screen options={{ title: 'Özel Ders' }} />
			{loading && !data ? (
				<LoadingState />
			) : error && !data ? (
				<ErrorState message={error} onRetry={reload} />
			) : (
				<ScrollView ref={scrollRef} className="flex-1" showsVerticalScrollIndicator={false}>
					<PageTitle
						title="Uzman öğretmenlerle"
						highlight="birebir özel ders"
						description="Öğretmeninizi seçin, ücretsiz deneme dersinizi planlayın, hedefinize göre çalışın."
					>
						<View className="flex-row gap-3">
							<Pressable
								onPress={scrollToTutors}
								className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-primary active:opacity-90"
							>
								<Text className="text-sm font-bold text-primary-foreground">Öğretmenleri gör</Text>
								<ArrowRight size={16} color={colors.primaryForeground} />
							</Pressable>
							<Pressable
								onPress={scrollToSteps}
								className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-border bg-card active:bg-secondary"
							>
								<ArrowDown size={16} color={colors.foreground} />
								<Text className="text-sm font-bold text-foreground">Nasıl çalışır?</Text>
							</Pressable>
						</View>
					</PageTitle>

					<View className="gap-3 px-5">
						{HIGHLIGHTS.map((item) => (
							<View
								key={item.title}
								className="flex-row items-start gap-4 rounded-2xl border border-border bg-card p-4"
							>
								<View className="size-11 items-center justify-center rounded-xl bg-secondary">
									<item.icon size={20} color={colors.primary} />
								</View>
								<View className="flex-1 gap-1">
									<Text className="font-display text-foreground">{item.title}</Text>
									<Text className="text-sm leading-relaxed text-muted-foreground">{item.text}</Text>
								</View>
							</View>
						))}
					</View>

					<View
						onLayout={(e) => {
							tutorSectionY.current = e.nativeEvent.layout.y;
						}}
						className="px-4 py-8"
					>
						<View className="mb-4 rounded-3xl border border-border bg-card p-4">
							<ScrollView
								horizontal
								showsHorizontalScrollIndicator={false}
								contentContainerStyle={{ gap: 8 }}
								className="mb-3 grow-0"
							>
								{subjectFilters.map((subject) => (
									<Pressable
										key={subject.id}
										onPress={() => setSelectedSubject(subject.id)}
										className={cn(
											'rounded-full px-4 py-2',
											selectedSubject === subject.id ? 'bg-primary' : 'bg-muted',
										)}
									>
										<Text
											className={cn(
												'text-sm font-medium',
												selectedSubject === subject.id
													? 'text-primary-foreground'
													: 'text-muted-foreground',
											)}
										>
											{subject.name} ({subject.count})
										</Text>
									</Pressable>
								))}
							</ScrollView>

							<View className="mb-3 flex-row items-center gap-2 rounded-xl border border-input bg-card px-3">
								<Search size={16} color={colors.mutedForeground} />
								<TextInput
									accessibilityLabel="Öğretmen ara"
									value={searchQuery}
									onChangeText={setSearchQuery}
									placeholder="Öğretmen ara..."
									placeholderTextColor={colors.mutedForeground}
									className="flex-1 py-2.5 text-sm text-foreground"
								/>
							</View>

							<View className="flex-row gap-2">
								{SORT_OPTIONS.map((option) => (
									<Pressable
										key={option.id}
										onPress={() => setSortBy(option.id)}
										className={cn(
											'flex-1 items-center rounded-xl border px-2 py-2',
											sortBy === option.id
												? 'border-primary bg-primary/10'
												: 'border-input bg-card',
										)}
									>
										<Text
											className={cn(
												'text-xs font-medium',
												sortBy === option.id ? 'text-primary' : 'text-muted-foreground',
											)}
										>
											{option.label}
										</Text>
									</Pressable>
								))}
							</View>
						</View>

						{filteredTutors.length > 0 ? (
							<View className="gap-5">
								{filteredTutors.map((tutor) => (
									<TutorCard
										key={tutor.id}
										tutor={tutor}
										summary={ratingOf(tutor)}
										fallbackPhone={fallbackPhone}
										onPress={() => router.push(tutorPath(tutor))}
									/>
								))}
							</View>
						) : (
							<EmptyState
								title="Öğretmen bulunamadı"
								description="Arama kriterlerinizi değiştirmeyi deneyin veya tüm öğretmenleri görüntüleyin"
								actionLabel="Filtreleri Temizle"
								onAction={clearFilters}
							/>
						)}
					</View>

					<View
						onLayout={(e) => {
							stepsSectionY.current = e.nativeEvent.layout.y;
						}}
						className="mx-5 rounded-3xl bg-secondary px-6 py-8"
					>
						<Text className="font-display-bold text-[22px] tracking-tight text-foreground">
							Nasıl çalışır?
						</Text>
						<Text className="mt-2 text-base text-muted-foreground">
							Üç adımda ilk dersinize başlayın.
						</Text>
						<View className="mt-8 gap-6">
							{STEPS.map((step, index) => (
								<View key={step.title} className="flex-row gap-4">
									<View className="size-10 items-center justify-center rounded-full bg-primary/10">
										<Text className="text-lg font-bold text-primary">{index + 1}</Text>
									</View>
									<View className="flex-1">
										<Text className="text-lg font-bold text-foreground">{step.title}</Text>
										<Text className="mt-1 text-sm leading-relaxed text-muted-foreground">
											{step.description}
										</Text>
									</View>
								</View>
							))}
						</View>
					</View>

					<View className="m-5 gap-5 rounded-3xl bg-primary p-7">
						<View className="gap-2">
							<Text className="font-display-bold text-[22px] leading-[27px] tracking-tight text-primary-foreground">
								İlk ders ücretsiz.
							</Text>
							<Text className="text-base leading-relaxed text-primary-foreground/90">
								Öğretmeninizi seçin, ücretsiz deneme dersinizi planlayın; devam etmeye sonra karar
								verin.
							</Text>
						</View>
						<Pressable
							onPress={scrollToTutors}
							className="h-14 flex-row items-center gap-2.5 self-start rounded-2xl bg-accent px-6 active:opacity-90"
						>
							<Text className="text-base font-semibold text-accent-foreground">
								Öğretmenleri gör
							</Text>
							<ArrowRight size={18} color={colors.accentForeground} />
						</Pressable>
					</View>
				</ScrollView>
			)}
		</View>
	);
}
