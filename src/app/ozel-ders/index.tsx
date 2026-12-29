import { Stack, useRouter } from 'expo-router';
import {
	ArrowDown,
	ArrowRight,
	Award,
	CalendarCheck,
	ClipboardCheck,
	Gift,
	Users,
} from 'lucide-react-native';
import { type ComponentRef, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { TutorCard } from '@/components/features/tutoring/tutor-card';
import { SearchField } from '@/components/shared/search-field';
import { EmptyState, ErrorState, LoadingState, PageTitle } from '@/components/shared/states';
import { useAsync } from '@/hooks/use-async';
import { type ApiTutoringProfile, getContactPage, getTutoringProfiles, tutorPath } from '@/lib/api';
import { selectionFeedback } from '@/lib/haptics';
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
		title: 'Öğretmen profilleri',
		text: 'Her profilde branş, deneyim ve verdiği dersler.',
	},
	{
		icon: CalendarCheck,
		title: 'Rapora göre plan',
		text: 'Deneme raporunuzu öğretmeninize gönderin; dersi eksik konulara göre planlasın.',
	},
	{
		icon: Gift,
		title: 'Ücretsiz deneme dersi',
		text: 'Öğretmenler ilk dersi ücretsiz veriyor; devam etmeye sonra siz karar verirsiniz.',
	},
];

const SORT_OPTIONS = [
	{ id: 'experience', label: 'Deneyime göre' },
	{ id: 'price', label: 'Fiyata göre' },
] as const;

type SortBy = (typeof SORT_OPTIONS)[number]['id'];

const STEPS = [
	{
		title: 'Öğretmeni seç',
		description: 'Öğretmen profillerini ve verdiği dersleri inceleyin.',
	},
	{
		title: "WhatsApp'tan yaz",
		description:
			"Öğretmene WhatsApp'tan yazın ya da arayın. Hedefinizi, ücreti ve ders saatlerini öğretmenle doğrudan kararlaştırın.",
	},
	{
		title: 'Deneme dersiyle başla',
		description:
			'Öğretmen ilk dersi ücretsiz verir. Deneme raporunuz varsa gönderin; öğretmeniniz dersi eksik konulardan başlatabilir.',
	},
];

// Stable identity so the memoised lists below don't recompute on every render while loading.
const NO_TUTORS: ApiTutoringProfile[] = [];

export default function TutoringListScreen() {
	const router = useRouter();
	const colors = useThemeColors();
	const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
	const tutorSectionY = useRef(0);
	const stepsSectionY = useRef(0);

	const [searchQuery, setSearchQuery] = useState('');
	const [selectedSubject, setSelectedSubject] = useState('all');
	const [sortBy, setSortBy] = useState<SortBy>('experience');

	const { data, loading, error, reload } = useAsync(async () => {
		const [tutors, contact] = await Promise.all([
			getTutoringProfiles(),
			getContactPage().catch(() => null),
		]);
		return { tutors, fallbackPhone: contact?.phone || '05451304287' };
	}, []);

	const tutors = data?.tutors ?? NO_TUTORS;
	const fallbackPhone = data?.fallbackPhone ?? null;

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
			.sort((a, b) =>
				sortBy === 'price' ? a.price - b.price : b.exprienceYears - a.exprienceYears,
			);
	}, [tutors, searchQuery, selectedSubject, sortBy]);

	const scrollToTutors = () =>
		scrollRef.current?.scrollTo({ y: tutorSectionY.current, animated: true });
	const scrollToSteps = () =>
		scrollRef.current?.scrollTo({ y: stepsSectionY.current, animated: true });

	const clearFilters = () => {
		setSearchQuery('');
		setSelectedSubject('all');
	};

	// Tutors already on screen stay there while the list reloads, or when the reload fails.
	const waiting = loading && !data;
	const failed = !loading && error && !data;

	return (
		<View className="flex-1">
			<Stack.Screen options={{ title: 'Özel Ders' }} />
			{waiting ? <LoadingState /> : null}
			{failed ? <ErrorState message={error} onRetry={reload} /> : null}
			{waiting || failed ? null : (
				<ScrollView
					ref={scrollRef}
					className="flex-1"
					showsVerticalScrollIndicator={false}
					keyboardShouldPersistTaps="handled"
					keyboardDismissMode="on-drag"
				>
					<PageTitle
						title="Öğretmeninizle"
						highlight="birebir özel ders"
						description="Öğretmeninizi seçin, ücretsiz deneme dersinizi planlayın, hedefinize göre çalışın."
					>
						<View className="flex-row gap-3">
							<Pressable
								accessibilityRole="button"
								onPress={scrollToTutors}
								className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-primary active:opacity-90"
							>
								<Text className="text-sm font-bold text-primary-foreground">Öğretmenleri gör</Text>
								<ArrowRight size={16} color={colors.primaryForeground} />
							</Pressable>
							<Pressable
								accessibilityRole="button"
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

					<View className="mx-5 mt-3 gap-4 rounded-2xl border border-border bg-card p-5">
						<View className="flex-row items-start gap-4">
							<View className="size-11 items-center justify-center rounded-xl bg-accent">
								<ClipboardCheck size={20} color={colors.accentForeground} />
							</View>
							<View className="flex-1 gap-1">
								<Text className="font-display text-foreground">
									Önce ölçelim: hangi konuda eksik?
								</Text>
								<Text className="text-sm leading-relaxed text-muted-foreground">
									Ücretsiz denemeyi kayıt olmadan çözün, konu konu raporu alın. Raporu öğretmeninize
									gönderirseniz ilk derse onunla hazırlanabilir.
								</Text>
							</View>
						</View>
						<Pressable
							onPress={() => router.push('/deneme-sinavlari')}
							accessibilityRole="button"
							className="flex-row items-center justify-center gap-2 rounded-xl border border-input bg-card py-3 active:bg-muted"
						>
							<Text className="text-sm font-bold text-foreground">Ücretsiz deneme çöz</Text>
							<ArrowRight size={16} color={colors.foreground} />
						</Pressable>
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
										accessibilityRole="button"
										key={subject.id}
										onPress={() => {
											selectionFeedback();
											setSelectedSubject(subject.id);
										}}
										accessibilityState={{ selected: selectedSubject === subject.id }}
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

							<SearchField
								testID="tutor-search"
								className="mb-3"
								value={searchQuery}
								onChangeText={setSearchQuery}
								placeholder="Öğretmen ara..."
								accessibilityLabel="Öğretmen ara"
							/>

							<View className="flex-row gap-2">
								{SORT_OPTIONS.map((option) => (
									<Pressable
										accessibilityRole="button"
										key={option.id}
										onPress={() => {
											selectionFeedback();
											setSortBy(option.id);
										}}
										accessibilityState={{ selected: sortBy === option.id }}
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
							3 adımda başlayın
						</Text>
						<Text className="mt-2 text-base text-muted-foreground">
							Eksik konuyu bulun, doğru öğretmenle kapatın.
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
						<Text className="mt-8 border-t border-border pt-5 text-sm leading-relaxed text-muted-foreground">
							KetaLearn özel ders vermez; bağımsız öğretmenleri listeler ve sizi onlarla buluşturur.
							Ders ücretini her öğretmen kendisi belirler; ders saatini ve ödemeyi öğretmenle
							doğrudan kararlaştırırsınız. KetaLearn ne sizden ne de öğretmenden ücret ya da
							komisyon alır.
						</Text>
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
							accessibilityRole="button"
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
