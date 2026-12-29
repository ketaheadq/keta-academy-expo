import { useRouter } from 'expo-router';
import {
	ArrowUpRight,
	BookOpenCheck,
	FileText,
	type LucideIcon,
	MessageCircle,
	Target,
	Timer,
} from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { LinkChip } from '@/components/features/yazili/yazili-parts';
import { SHADOW_FLOAT } from '@/components/shared/fx';
import { AnimatedProgress } from '@/components/shared/motion';
import { SectionHeading } from '@/components/shared/states';
import { useAsync } from '@/hooks/use-async';
import { type ApiBlog, getBlogs } from '@/lib/api';
import { appHref, openExternalUrl, SITE_ORIGIN } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import { readingMinutes } from '@/lib/utils';
import {
	getYaziliCatalog,
	sinifLabel,
	siradakiYazili,
	YAZILI_BASE_PATH,
	yaziliLabel,
	yaziliPath,
} from '@/lib/yazili';

const STEPS: { icon: LucideIcon; title: string; text: string }[] = [
	{
		icon: Timer,
		title: 'Süreyle çöz',
		text: 'Kayıt olmadan başla. Süre, sen başla dediğinde işler.',
	},
	{
		icon: Target,
		title: 'Netini hemen gör',
		text: 'Bitirdiğin an netin, cevaplar ve konu konu başarın ekranda.',
	},
	{
		icon: BookOpenCheck,
		title: 'Eksiğini kapat',
		text: 'Eksik konuların için izlemen gereken dersler listelenir.',
	},
];

/** How an exam works, in three steps, above the exam cards. */
export function ExamSteps() {
	const colors = useThemeColors();
	return (
		<View className="mb-5 gap-4">
			{STEPS.map((step) => (
				<View key={step.title} className="flex-row items-start gap-3">
					<View className="size-10 items-center justify-center rounded-xl bg-secondary">
						<step.icon size={18} color={colors.primary} />
					</View>
					<View className="flex-1">
						<Text className="font-semibold text-foreground">{step.title}</Text>
						<Text className="text-sm leading-relaxed text-muted-foreground">{step.text}</Text>
					</View>
				</View>
			))}
		</View>
	);
}

/** Links to the maths page of the yazılı students are preparing for now, one per grade. */
export function HomeYazililar() {
	const { data } = useAsync(getYaziliCatalog);
	const next = siradakiYazili();
	const groups = (data ?? []).filter(
		(group) =>
			group.dersSlug === 'matematik' && group.donem === next.donem && group.yazili === next.yazili,
	);
	if (!groups.length) return null;
	return (
		<View className="mb-8 px-5">
			<SectionHeading
				eyebrow="Yazılı hazırlık"
				title={`${yaziliLabel(groups[0])} soruları`}
				description="Sınıfını seç, matematik yazılısına kayıt olmadan ücretsiz hazırlan."
			/>
			<View className="flex-row flex-wrap gap-2">
				{groups.map((group) => (
					<LinkChip
						key={yaziliPath(group)}
						href={appHref(yaziliPath(group))}
						label={`${sinifLabel(group.sinif)} ${group.ders}`}
					/>
				))}
				<LinkChip testID="home-yazili-all" href={appHref(YAZILI_BASE_PATH)} label="Tüm yazılılar" />
			</View>
		</View>
	);
}

const GUIDE_COUNT = 4;

/** Popular posts first, then the newest; only posts whose page is known can be opened. */
async function getGuides(): Promise<ApiBlog[]> {
	const posts = (await getBlogs()).filter((blog) => blog.page?.slug);
	return [
		...posts.filter((blog) => blog.isPopular),
		...posts.filter((blog) => !blog.isPopular),
	].slice(0, GUIDE_COUNT);
}

export function HomeGuides() {
	const router = useRouter();
	const colors = useThemeColors();
	const { data } = useAsync(getGuides);
	if (!data?.length) return null;
	return (
		<View className="mb-8 px-5">
			<SectionHeading
				eyebrow="Rehberler"
				title="Popüler rehberler"
				description="LGS, YKS ve okul sınavlarına hazırlanırken en çok okunan yazılar."
				actionLabel="Tüm yazılar"
				onAction={() => router.push('/blog')}
			/>
			<View className="gap-3">
				{data.map((post) => (
					<Pressable
						key={post.documentId}
						onPress={() => router.push(appHref(`/sayfalar/${post.page?.slug}/${post.slug}`))}
						accessibilityRole="link"
						className="gap-3 rounded-2xl border border-border bg-card p-4 active:bg-muted"
					>
						{post.category ? (
							<Text className="text-xs font-semibold text-primary">{post.category}</Text>
						) : null}
						<Text className="leading-snug font-semibold text-foreground">{post.title}</Text>
						<View className="flex-row items-center justify-between">
							<Text className="text-xs text-muted-foreground">
								{readingMinutes(post.content)} dk okuma
							</Text>
							<ArrowUpRight size={14} color={colors.mutedForeground} />
						</View>
					</Pressable>
				))}
			</View>
		</View>
	);
}

const SAMPLE_TOPICS = [
	{ label: 'Üslü İfadeler', value: 83 },
	{ label: 'Çarpanlar ve Katlar', value: 60 },
	{ label: 'Kareköklü İfadeler', value: 25 },
];

/** For parents: what the exam report shows, on a sample. */
export function HomeParents() {
	const router = useRouter();
	const colors = useThemeColors();
	/** Strong topics in blue, middling in amber, weak in red, as in the report. */
	const meterColor = (value: number) => {
		if (value >= 75) return colors.primary;
		return value >= 50 ? colors.accent : '#E5484D';
	};
	const openSample = () => openExternalUrl(`${SITE_ORIGIN}/ornek-deneme-raporu.pdf`);

	return (
		<View className="px-5">
			<View className="gap-5 rounded-[22px] border border-border bg-card p-6" style={SHADOW_FLOAT}>
				<View className="self-start rounded-full bg-secondary px-3 py-1.5">
					<Text className="text-xs font-semibold text-secondary-foreground">Veliler için</Text>
				</View>
				<Text className="font-display-bold text-[26px] leading-[30px] tracking-tight text-foreground">
					Çocuğunuz nerede eksik, <Text className="text-primary">birlikte görün.</Text>
				</Text>
				<Text className="text-base leading-relaxed text-muted-foreground">
					Ücretsiz deneme çözüldükten sonra konu bazlı analiz hazırlanır. Yanlış sorular, izlenmesi
					gereken dersler ve sıradaki adım tek bir raporda buluşur.
				</Text>

				<View className="gap-4 rounded-2xl border border-border bg-background p-4">
					<View className="border-b border-border pb-3">
						<Text className="text-xs font-semibold text-muted-foreground">
							Örnek rapor · Konu analizi
						</Text>
						<Text className="mt-1 font-display text-base tracking-tight text-foreground">
							Konu bazlı başarı
						</Text>
					</View>
					{SAMPLE_TOPICS.map((topic) => (
						<View key={topic.label} className="gap-1.5">
							<View className="flex-row justify-between">
								<Text className="text-sm font-medium text-foreground">{topic.label}</Text>
								<Text className="text-sm font-semibold text-foreground">%{topic.value}</Text>
							</View>
							<AnimatedProgress
								progress={topic.value}
								className="h-2"
								color={meterColor(topic.value)}
								accessibilityLabel={`${topic.label} başarısı`}
							/>
						</View>
					))}
					<View className="gap-1 rounded-xl bg-secondary p-3">
						<Text className="text-xs font-semibold text-primary">Örnek yorum</Text>
						<Text className="text-sm leading-relaxed text-secondary-foreground">
							“Önce kareköklü ifadelere odaklan. Ardından sadeleştirme videosunu izle.”
						</Text>
					</View>
				</View>

				<View className="gap-3">
					<Pressable
						onPress={() => router.push('/deneme-sinavlari')}
						accessibilityRole="button"
						className="items-center justify-center rounded-full bg-primary py-3.5 active:bg-primary/90"
					>
						<Text className="text-sm font-bold text-primary-foreground">Ücretsiz deneme çöz</Text>
					</Pressable>
					<Pressable
						onPress={() => router.push('/ozel-ders')}
						accessibilityRole="button"
						className="flex-row items-center justify-center gap-2 rounded-full border border-input bg-card py-3.5 active:bg-muted"
					>
						<MessageCircle size={16} color={colors.foreground} />
						<Text className="text-sm font-bold text-foreground">Birlikte değerlendirelim</Text>
					</Pressable>
					<Pressable
						onPress={openSample}
						accessibilityRole="link"
						className="flex-row items-center justify-center gap-2 py-1 active:opacity-70"
					>
						<FileText size={15} color={colors.primary} />
						<Text className="text-sm font-semibold text-primary">Örnek PDF raporu inceleyin</Text>
					</Pressable>
				</View>
			</View>
		</View>
	);
}
