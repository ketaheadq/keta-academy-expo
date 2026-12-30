import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { DenemeCard } from '@/components/features/deneme/deneme-card';
import {
	InlineLink,
	KonuDagilimi,
	LinkChip,
	Section,
	SoruOnizleme,
	TopicList,
	YaziliCard,
} from '@/components/features/yazili/yazili-parts';
import { YaziliScreen } from '@/components/features/yazili/yazili-screen';
import { FaqAccordion } from '@/components/shared/faq-accordion';
import { PageTitle } from '@/components/shared/states';
import { useAsync } from '@/hooks/use-async';
import { getDeneme } from '@/lib/deneme';
import { appHref } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import {
	findCourse,
	getYaziliCatalog,
	parseSinifSegment,
	parseYaziliSegment,
	sameYazili,
	schoolYear,
	sinifLabel,
	type YaziliGroup,
	yaziliDonemi,
	yaziliFullLabel,
	yaziliKonulari,
	yaziliLabel,
	yaziliPath,
} from '@/lib/yazili';

const PREVIEW_COUNT = 3;
const EXACT_SCOPE =
	'Yazılının kesin kapsamını okulunuzun ve öğretmeninizin açıkladığı konu soru dağılım tablosu belirler.';

async function loadYazili(params: { sinif: string; ders: string; yazili: string }) {
	const sinif = parseSinifSegment(params.sinif);
	const term = parseYaziliSegment(params.yazili);
	if (!sinif || !term) return null;
	const wanted = { sinif, dersSlug: params.ders, ...term };
	const catalog = await getYaziliCatalog();
	const group = catalog.find((entry) => sameYazili(entry, wanted));
	if (!group) return null;
	const [course, detail, topics] = await Promise.all([
		findCourse(sinif, params.ders),
		getDeneme(group.denemeler[0].slug).catch(() => null),
		yaziliKonulari(group),
	]);
	const sameGrade = catalog.filter((other) => other.sinif === sinif && other !== group);
	return {
		group,
		course,
		topics,
		questions: detail?.sorular ?? [],
		sameSubject: sameGrade.filter((other) => other.dersSlug === group.dersSlug),
		sameTerm: sameGrade.filter(
			(other) =>
				other.dersSlug !== group.dersSlug &&
				other.donem === group.donem &&
				other.yazili === group.yazili,
		),
	};
}

function buildFaq(group: YaziliGroup) {
	const label = yaziliFullLabel(group);
	const [first] = group.denemeler;
	const topics = group.konular.map((konu) => konu.ad).join(', ');
	return [
		{
			question: `${label} sınavında hangi konular çıkar?`,
			answer: topics
				? `Bu seviye tespit sınavı şu konuları kapsıyor: ${topics}. ${EXACT_SCOPE}`
				: EXACT_SCOPE,
		},
		{
			question: `${label} ne zaman yapılır?`,
			answer: `Okullar tarihleri kendileri belirler; ${yaziliLabel(group).toLocaleLowerCase('tr')} genellikle ${yaziliDonemi(group)} döneminde yapılır. Çalışmaya sınavdan en az iki hafta önce başlamanı öneririz.`,
		},
		{
			question: 'Sınavı çözmek için kayıt olmam gerekiyor mu?',
			answer:
				'Hayır. Sınavı kayıt olmadan, ücretsiz çözebilirsin. Üye olursan sonuçların hesabına kaydedilir.',
		},
		{
			question: 'Sınav bitince ne görürüm?',
			answer: `Doğru, yanlış, boş sayını, netini, soruların cevaplarını ve konu konu başarını hemen görürsün. Çözümleri ve çalışman gereken konuları içeren PDF raporun form doldurmadan, ücretsiz açılır; istersen velinle paylaşırsın. Sınav ${first.soruSayisi} soru ve ${first.sureDakika} dakikadır.`,
		},
	];
}

const steps = (minutes: number) => [
	{ title: 'Kayıt olmadan çöz', text: `${minutes} dakikalık sınavı telefonundan çöz.` },
	{
		title: 'Netini hemen gör',
		text: 'Doğru, yanlış, boş sayın ve netin sınav biter bitmez ekranda.',
	},
	{
		title: 'Eksiklerini kapat',
		text: 'Konu konu başarın ve çalışman gereken konular ücretsiz raporunda. Form doldurman gerekmez.',
	},
];

function HowItWorks({ minutes }: Readonly<{ minutes: number }>) {
	return (
		<Section title="Nasıl çalışır?">
			<View className="gap-3">
				{steps(minutes).map((step, index) => (
					<View
						key={step.title}
						className="flex-row gap-4 rounded-2xl border border-border bg-card p-4"
					>
						<View className="size-9 items-center justify-center rounded-full bg-primary/10">
							<Text className="font-bold text-primary">{index + 1}</Text>
						</View>
						<View className="flex-1">
							<Text className="font-semibold text-foreground">{step.title}</Text>
							<Text className="mt-1 text-sm leading-relaxed text-muted-foreground">
								{step.text}
							</Text>
						</View>
					</View>
				))}
			</View>
		</Section>
	);
}

function YaziliPage({
	group,
	course,
	topics,
	questions,
	sameSubject,
	sameTerm,
}: Readonly<NonNullable<Awaited<ReturnType<typeof loadYazili>>>>) {
	const router = useRouter();
	const colors = useThemeColors();
	const label = yaziliFullLabel(group);
	const [first] = group.denemeler;
	const openExam = (slug: string) => router.push(`/deneme-sinavlari/${slug}`);

	return (
		<>
			<PageTitle
				title={`${label} soruları`}
				description={`${schoolYear()} eğitim yılı ${label.toLocaleLowerCase('tr')} sınavına hazırlan. ${first.soruSayisi} soruluk seviye tespit sınavını kayıt olmadan online çöz; bitince netini ve hangi konularda eksik olduğunu hemen gör.`}
			>
				<Pressable
					testID="yazili-start"
					onPress={() => openExam(first.slug)}
					accessibilityRole="button"
					className="h-12 flex-row items-center justify-center gap-2 rounded-xl bg-primary active:opacity-90"
				>
					<Text className="text-sm font-bold text-primary-foreground">Sınavı başlat</Text>
					<ArrowRight size={16} color={colors.primaryForeground} />
				</Pressable>
			</PageTitle>

			<View className="gap-4 px-5 pb-10">
				{group.denemeler.map((deneme) => (
					<DenemeCard key={deneme.slug} deneme={deneme} onPress={() => openExam(deneme.slug)} />
				))}
			</View>

			{topics.length ? (
				<Section title="Konulara göre soru dağılımı">
					<Text className="mb-4 leading-relaxed text-muted-foreground">
						Seviye tespit {group.denemeler.length > 1 ? 'sınavlarındaki' : 'sınavındaki'}{' '}
						{topics.reduce((total, konu) => total + konu.soru, 0)} sorunun konulara dağılımı ve
						çalışırken izleyebileceğin ücretsiz dersler. Bu, KetaLearn sınavının dağılımıdır; kesin
						kapsam için okulunun konu soru dağılım tablosuna da bak.
					</Text>
					<KonuDagilimi konular={topics} />
				</Section>
			) : null}

			{!topics.length && group.konular.length ? (
				<Section title="Bu yazılıda çıkan konular">
					<TopicList topics={group.konular.map((konu) => konu.ad)} />
					<Text className="mt-3 text-sm text-muted-foreground">
						Kesin kapsam için okulunun konu soru dağılım tablosuna da bak.
					</Text>
				</Section>
			) : null}

			{questions.length ? (
				<Section title={`Sınavdan ilk ${Math.min(PREVIEW_COUNT, questions.length)} soru`}>
					<SoruOnizleme sorular={questions.slice(0, PREVIEW_COUNT)} />
					<Text className="mt-4 leading-relaxed text-muted-foreground">
						Cevaplar ve konu raporu sınavı bitirince açılır.{' '}
						<InlineLink href={`/deneme-sinavlari/${first.slug}`}>
							Tüm {questions.length} soruyu çöz
						</InlineLink>
					</Text>
				</Section>
			) : null}

			<HowItWorks minutes={first.sureDakika} />

			<Section title="Sıkça sorulan sorular">
				<FaqAccordion items={buildFaq(group)} />
			</Section>

			{course || sameSubject.length ? (
				<Section title={`${sinifLabel(group.sinif)} ${group.ders}: diğer yazılılar`}>
					<View className="gap-4">
						{sameSubject.map((other) => (
							<YaziliCard key={yaziliPath(other)} group={other} />
						))}
					</View>
					{course ? (
						<Text className="mt-4 leading-relaxed text-muted-foreground">
							Eksik konular için{' '}
							<InlineLink href={appHref(`/courses/${course.slug}`)}>
								{course.title} konu anlatımı videoları
							</InlineLink>{' '}
							ücretsiz.
						</Text>
					) : null}
				</Section>
			) : null}

			{sameTerm.length ? (
				<Section title={`${sinifLabel(group.sinif)} ${yaziliLabel(group)}: diğer dersler`}>
					<View className="flex-row flex-wrap gap-2">
						{sameTerm.map((other) => (
							<LinkChip
								key={yaziliPath(other)}
								href={appHref(yaziliPath(other))}
								label={yaziliFullLabel(other)}
							/>
						))}
					</View>
				</Section>
			) : null}

			<Section title="Birebir destek">
				<Text className="leading-relaxed text-muted-foreground">
					Raporda eksik çıkan konuları bir öğretmenle çalışmak istersen{' '}
					<InlineLink href="/ozel-ders">özel ders veren öğretmenleri</InlineLink> incele; raporunu
					öğretmene gönderirsen ilk görüşmede birlikte değerlendirebilirsiniz.
				</Text>
			</Section>
		</>
	);
}

export default function YaziliDetailScreen() {
	const params = useLocalSearchParams<{ sinif: string; ders: string; yazili: string }>();
	const state = useAsync(() => loadYazili(params), [params.sinif, params.ders, params.yazili]);
	const title = state.data ? yaziliFullLabel(state.data.group) : 'Yazılı Soruları';
	return (
		<YaziliScreen title={title} state={state}>
			{(page) => <YaziliPage {...page} />}
		</YaziliScreen>
	);
}
