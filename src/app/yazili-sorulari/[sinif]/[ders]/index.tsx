import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import {
	InlineLink,
	Section,
	TopicList,
	YaziliCard,
} from '@/components/features/yazili/yazili-parts';
import { YaziliScreen } from '@/components/features/yazili/yazili-screen';
import { PageTitle } from '@/components/shared/states';
import { useAsync } from '@/hooks/use-async';
import { appHref } from '@/lib/routes';
import {
	findCourse,
	getYaziliCatalog,
	parseSinifSegment,
	schoolYear,
	sinifLabel,
	yaziliPath,
} from '@/lib/yazili';

export default function DersYaziliScreen() {
	const params = useLocalSearchParams<{ sinif: string; ders: string }>();
	const state = useAsync(async () => {
		const sinif = parseSinifSegment(params.sinif);
		const groups = (await getYaziliCatalog()).filter(
			(group) => group.sinif === sinif && group.dersSlug === params.ders,
		);
		if (!sinif || !groups.length) return null;
		const label = `${sinifLabel(sinif)} ${groups[0].ders}`;
		return { label, groups, course: await findCourse(sinif, params.ders) };
	}, [params.sinif, params.ders]);
	const title = state.data ? `${state.data.label} Yazılı Soruları` : 'Yazılı Soruları';

	return (
		<YaziliScreen title={title} state={state}>
			{({ label, groups, course }) => {
				const konular = [
					...new Set(groups.flatMap((group) => group.konular.map((konu) => konu.ad))),
				];
				return (
					<>
						<PageTitle
							title={`${label} yazılı soruları`}
							description={`${schoolYear()} eğitim yılı ${label} yazılılarına dönem dönem hazırlan. Her yazılı için ayrı bir seviye tespit sınavı var: kayıt olmadan çöz, bitince netini hemen gör. Hangi konulara çalışman gerektiğini ücretsiz raporun gösterir.`}
						/>
						<View className="gap-4 px-5 pb-10">
							{groups.map((group) => (
								<YaziliCard key={yaziliPath(group)} group={group} />
							))}
						</View>
						{konular.length ? (
							<Section title={`${label} yazılılarında çıkan konular`}>
								<TopicList topics={konular} />
							</Section>
						) : null}
						{course ? (
							<Section title="Konu anlatımı">
								<Text className="leading-relaxed text-muted-foreground">
									Eksik çıktığın konuları{' '}
									<InlineLink href={appHref(`/courses/${course.slug}`)}>
										{course.title} konu anlatımı videolarından
									</InlineLink>{' '}
									ücretsiz çalışabilirsin.
								</Text>
							</Section>
						) : null}
					</>
				);
			}}
		</YaziliScreen>
	);
}
