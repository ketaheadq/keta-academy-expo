import { Text, View } from 'react-native';
import { InlineLink, LinkChip, Section } from '@/components/features/yazili/yazili-parts';
import { YaziliScreen } from '@/components/features/yazili/yazili-screen';
import { PageTitle } from '@/components/shared/states';
import { useAsync } from '@/hooks/use-async';
import { appHref } from '@/lib/routes';
import {
	dersPath,
	getYaziliCatalog,
	schoolYear,
	sinifLabel,
	sinifPath,
	type YaziliGroup,
} from '@/lib/yazili';

function GradeSection({ sinif, groups }: Readonly<{ sinif: number; groups: YaziliGroup[] }>) {
	const dersler = [...new Map(groups.map((group) => [group.dersSlug, group])).values()];
	return (
		<Section title={`${sinifLabel(sinif)} yazılı soruları`}>
			<Text className="mb-4 text-muted-foreground">
				<InlineLink href={appHref(sinifPath(sinif))}>{sinifLabel(sinif)} tüm yazılılar</InlineLink>{' '}
				· {groups.length} yazılı
			</Text>
			<View className="flex-row flex-wrap gap-2">
				{dersler.map((group) => (
					<LinkChip
						key={group.dersSlug}
						testID={`yazili-ders-${sinif}-${group.dersSlug}`}
						href={appHref(dersPath(group))}
						label={`${sinifLabel(sinif)} ${group.ders}`}
					/>
				))}
			</View>
		</Section>
	);
}

export default function YaziliSorulariScreen() {
	const state = useAsync(getYaziliCatalog);
	return (
		<YaziliScreen title="Yazılı Soruları" state={state}>
			{(catalog) => {
				const grades = [...new Set(catalog.map((group) => group.sinif))];
				return (
					<>
						<PageTitle
							title="Yazılı soruları"
							description={`${schoolYear()} eğitim yılı için sınıfını ve dersini seç, yazılıya özel seviye tespit sınavını kayıt olmadan online çöz. Bitince netini hemen gör. Hangi konulara çalışman gerektiğini ücretsiz raporun gösterir.`}
						/>
						{grades.length ? null : (
							<Text className="px-5 text-muted-foreground">
								Yazılı sınavları yakında burada olacak.
							</Text>
						)}
						{grades.map((sinif) => (
							<GradeSection
								key={sinif}
								sinif={sinif}
								groups={catalog.filter((group) => group.sinif === sinif)}
							/>
						))}
					</>
				);
			}}
		</YaziliScreen>
	);
}
