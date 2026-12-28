import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { InlineLink, Section, YaziliCard } from '@/components/features/yazili/yazili-parts';
import { YaziliScreen } from '@/components/features/yazili/yazili-screen';
import { PageTitle } from '@/components/shared/states';
import { useAsync } from '@/hooks/use-async';
import { appHref } from '@/lib/routes';
import {
	dersPath,
	getYaziliCatalog,
	parseSinifSegment,
	schoolYear,
	sinifLabel,
	yaziliPath,
} from '@/lib/yazili';

export default function SinifYaziliScreen() {
	const { sinif: segment } = useLocalSearchParams<{ sinif: string }>();
	const sinif = parseSinifSegment(segment);
	const state = useAsync(async () => {
		const groups = (await getYaziliCatalog()).filter((group) => group.sinif === sinif);
		return sinif && groups.length ? { sinif, groups } : null;
	}, [segment]);
	const title = sinif ? `${sinifLabel(sinif)} Yazılı Soruları` : 'Yazılı Soruları';

	return (
		<YaziliScreen title={title} state={state}>
			{({ sinif: grade, groups }) => {
				const label = sinifLabel(grade);
				const dersler = [...new Map(groups.map((group) => [group.dersSlug, group.ders]))];
				return (
					<>
						<PageTitle
							title={`${label} yazılı soruları`}
							description={`${schoolYear()} eğitim yılı ${label.toLocaleLowerCase('tr')} ${dersler
								.map(([, ders]) => ders)
								.join(
									', ',
								)} yazılılarına hazırlan. Her yazılı için hazırlanan seviye tespit sınavını kayıt olmadan çöz.`}
						/>
						{dersler.map(([dersSlug, ders]) => (
							<Section key={dersSlug} title={`${label} ${ders} yazılı soruları`}>
								<View className="gap-4">
									{groups
										.filter((group) => group.dersSlug === dersSlug)
										.map((group) => (
											<YaziliCard key={yaziliPath(group)} group={group} />
										))}
								</View>
								<Text className="mt-4">
									<InlineLink href={appHref(dersPath({ sinif: grade, dersSlug }))}>
										{label} {ders} yazılılarının hepsi
									</InlineLink>
								</Text>
							</Section>
						))}
					</>
				);
			}}
		</YaziliScreen>
	);
}
