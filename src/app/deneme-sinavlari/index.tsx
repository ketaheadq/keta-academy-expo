import { Stack, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { DenemeCard } from '@/components/features/deneme/deneme-card';
import { InlineLink } from '@/components/features/yazili/yazili-parts';
import { type ChipOption, FilterChips } from '@/components/shared/filter-chips';
import { EmptyState, ErrorState, LoadingState, PageTitle } from '@/components/shared/states';
import { useAsync } from '@/hooks/use-async';
import { type DenemeSummary, getDenemeler, lgsOnce, SINAV_TURU_LABEL } from '@/lib/deneme';
import { appHref } from '@/lib/routes';
import { YAZILI_BASE_PATH } from '@/lib/yazili';

type Filters = { sinav: string; sinif: string; ders: string };

const NO_FILTER: Filters = { sinav: '', sinif: '', ders: '' };
const ALL: ChipOption = { value: '', label: 'Tümü' };

/** Only the types that have an exam are offered. YKS stands for its two sessions together. */
const EXAMS: (ChipOption & { types: DenemeSummary['sinavTuru'][] })[] = [
	{ value: 'okul', label: SINAV_TURU_LABEL.Okul, types: ['Okul'] },
	{ value: 'lgs', label: SINAV_TURU_LABEL.LGS, types: ['LGS'] },
	{ value: 'yks', label: 'YKS (TYT + AYT)', types: ['TYT', 'AYT'] },
	{ value: 'tyt', label: SINAV_TURU_LABEL.TYT, types: ['TYT'] },
	{ value: 'ayt', label: SINAV_TURU_LABEL.AYT, types: ['AYT'] },
];

const leadingNumber = (text: string) => Number.parseInt(text, 10) || 0;

/** The grades or subjects the exams have, in natural order (5. Sınıf before 10. Sınıf). */
function optionsFrom(items: ({ title: string; slug: string } | null)[]): ChipOption[] {
	const titles = new Map(items.flatMap((item) => (item ? [[item.slug, item.title] as const] : [])));
	const options = [...titles].map(([value, label]) => ({ value, label }));
	options.sort(
		(a, b) =>
			leadingNumber(a.label) - leadingNumber(b.label) || a.label.localeCompare(b.label, 'tr'),
	);
	return [ALL, ...options];
}

export default function DenemeSinavlariScreen() {
	const router = useRouter();
	const { data, loading, error, reload } = useAsync(getDenemeler);
	const [filters, setFilters] = useState(NO_FILTER);
	const choose = (change: Partial<Filters>) => setFilters((now) => ({ ...now, ...change }));

	const grades = useMemo(() => optionsFrom((data ?? []).map((deneme) => deneme.sinif)), [data]);
	const subjects = useMemo(() => optionsFrom((data ?? []).map((deneme) => deneme.ders)), [data]);
	const exams = EXAMS.filter((exam) =>
		data?.some((deneme) => exam.types.includes(deneme.sinavTuru)),
	);
	const lgs = data?.find((deneme) => deneme.sinavTuru === 'LGS');
	const types = EXAMS.find((exam) => exam.value === filters.sinav)?.types;
	const visible = lgsOnce(data ?? []).filter(
		(deneme) =>
			(!types || types.includes(deneme.sinavTuru)) &&
			(!filters.sinif || deneme.sinif?.slug === filters.sinif) &&
			(!filters.ders || deneme.ders?.slug === filters.ders),
	);

	return (
		<>
			<Stack.Screen options={{ title: 'Deneme Sınavları' }} />
			{loading ? <LoadingState /> : null}
			{!loading && error ? <ErrorState message={error} onRetry={reload} /> : null}
			{loading || error ? null : (
				<ScrollView
					testID="exams-scroll"
					className="flex-1"
					contentContainerStyle={{ paddingBottom: 24 }}
				>
					<PageTitle
						title="Çocuğunuz LGS'ye mi"
						highlight="hazırlanıyor?"
						description="KetaLearn'de ücretsiz deneme çözsün, neti ve konu raporu hemen çıksın, raporu size WhatsApp'tan göndersin."
					>
						{lgs ? (
							<Pressable
								testID="lgs-exam-open"
								onPress={() => router.push(`/deneme-sinavlari/${lgs.slug}`)}
								accessibilityRole="link"
								className="mb-4 self-start rounded-full bg-primary px-6 py-3.5 active:bg-primary/90"
							>
								<Text className="text-sm font-bold text-primary-foreground">
									{lgs.ders
										? `LGS ${lgs.ders.title.toLocaleLowerCase('tr-TR')} denemesini aç`
										: 'LGS denemesini aç'}
								</Text>
							</Pressable>
						) : null}
						<Text className="leading-6 text-muted-foreground">
							Okul yazılısına mı hazırlanıyorsun?{' '}
							<InlineLink href={appHref(YAZILI_BASE_PATH)}>
								Sınıfına ve dönemine göre yazılı soruları
							</InlineLink>
							{' · '}
							<InlineLink href={appHref('/hesaplama')}>
								LGS puan ve net hesaplama araçları
							</InlineLink>
						</Text>
					</PageTitle>

					{data?.length ? (
						<View className="gap-5 px-4">
							<View className="gap-4 rounded-[22px] border border-border bg-card p-4">
								<FilterChips
									label="Sınav"
									testID="exam-type"
									options={[ALL, ...exams]}
									value={filters.sinav}
									onChange={(sinav) => choose({ sinav })}
								/>
								<FilterChips
									label="Sınıf"
									testID="exam-grade"
									options={grades}
									value={filters.sinif}
									onChange={(sinif) => choose({ sinif })}
								/>
								<FilterChips
									label="Ders"
									testID="exam-subject"
									options={subjects}
									value={filters.ders}
									onChange={(ders) => choose({ ders })}
								/>
							</View>

							<Text testID="exams-count" className="px-1 text-sm text-muted-foreground">
								{visible.length} deneme
							</Text>

							{visible.map((deneme, index) => (
								<DenemeCard
									key={deneme.documentId}
									deneme={deneme}
									index={index}
									onPress={() => router.push(`/deneme-sinavlari/${deneme.slug}`)}
								/>
							))}
							{visible.length ? null : (
								<View className="items-center gap-3 rounded-2xl border border-border bg-card p-8">
									<Text className="text-center text-muted-foreground">
										Bu seçime uyan deneme henüz yok.
									</Text>
									<Pressable
										onPress={() => setFilters(NO_FILTER)}
										accessibilityRole="button"
										hitSlop={8}
									>
										<Text className="font-semibold text-foreground underline">
											Tüm denemeleri göster
										</Text>
									</Pressable>
								</View>
							)}
						</View>
					) : (
						<EmptyState title="Henüz deneme sınavı yok" />
					)}
				</ScrollView>
			)}
		</>
	);
}
