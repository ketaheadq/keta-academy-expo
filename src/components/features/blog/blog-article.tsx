import { Link, useRouter } from 'expo-router';
import {
	ArrowRight,
	Calculator,
	Calendar,
	ChevronDown,
	ChevronUp,
	ClipboardCheck,
	Clock,
	FileText,
	type LucideIcon,
	RefreshCw,
} from 'lucide-react-native';
import { type ComponentRef, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { BlogShare } from '@/components/features/blog/blog-share';
import { BlogSurpriz } from '@/components/features/blog/blog-surpriz';
import { BrandMark } from '@/components/shared/brand-mark';
import { BlogCard } from '@/components/shared/cards/blog-card';
import { RichText } from '@/components/shared/rich-text';
import { SectionHeading } from '@/components/shared/states';
import { Image } from '@/components/ui/image';
import { useAsync } from '@/hooks/use-async';
import { type ApiBlog, type ApiPage, mediaUrl } from '@/lib/api';
import { blogMinutes, buildArticle, getMorePosts } from '@/lib/blog';
import { type BlogLink, blogLinks } from '@/lib/blog-links';
import { getDenemeler } from '@/lib/deneme';
import { appHref, SITE_ORIGIN } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import { cn, formatDateTR } from '@/lib/utils';

/** The text card's padding and border, between its edge and the first line. */
const CARD_INSET = 21;

/** A blog post: title, summary and cover, the text with its contents, then where to go next. */
export function BlogArticle({
	blog,
	page,
}: Readonly<{ blog: ApiBlog; page: Pick<ApiPage, 'slug' | 'title'> }>) {
	const { height } = useWindowDimensions();
	const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
	const article = useMemo(() => buildArticle(blog), [blog]);
	// Where the text starts, each heading in it, and where it ends, for the contents list and
	// the surprise question.
	const textTop = useRef(0);
	const headingTops = useRef<Record<number, number>>({});
	const [textEnd, setTextEnd] = useState<number | null>(null);
	const [finished, setFinished] = useState(false);
	if (!finished && textEnd !== null && textEnd < height / 2) setFinished(true);

	const cover = mediaUrl(blog.image?.url);
	const summary = blog.SEO?.metaDescription?.trim();
	const published = formatDateTR(blog.publishedAt, true);
	const updated = formatDateTR(blog.updatedAt, true);

	return (
		<ScrollView
			ref={scrollRef}
			testID="blog-article"
			contentContainerStyle={{ paddingBottom: 40 }}
			scrollEventThrottle={100}
			onScroll={({ nativeEvent }) => {
				if (finished || textEnd === null) return;
				const { contentOffset, layoutMeasurement } = nativeEvent;
				if (contentOffset.y + layoutMeasurement.height >= textEnd) setFinished(true);
			}}
		>
			<View className="px-4 pt-6">
				<Text className="text-sm font-semibold text-muted-foreground">
					<Link href={appHref(`/sayfalar/${page.slug}`)}>
						<Text className="text-primary">{page.title}</Text>
					</Link>
					{blog.category ? `  ·  ${blog.category}` : ''}
				</Text>
				<Text
					accessibilityRole="header"
					className="mt-3 font-display-bold text-[28px] leading-[34px] tracking-tight text-foreground"
				>
					{blog.title}
				</Text>
				{summary ? (
					<Text className="mt-3 text-base leading-6 text-muted-foreground">{summary}</Text>
				) : null}
				<View className="mt-4 flex-row flex-wrap gap-x-4 gap-y-2">
					<Meta icon={Calendar} text={published} />
					<Meta icon={Clock} text={`${blogMinutes(blog)} dk okuma`} />
					{updated && updated !== published ? (
						<Meta icon={RefreshCw} text={`Güncellendi: ${updated}`} />
					) : null}
				</View>
				{cover ? (
					<View className="mt-5">
						<Image
							source={{ uri: cover }}
							accessibilityLabel={blog.image?.alternativeText || blog.title}
							className="w-full rounded-2xl bg-muted"
							style={{ aspectRatio: 16 / 9 }}
						/>
						{article.coverCaption ? (
							<Text className="mt-2 text-xs leading-4 text-muted-foreground">
								{article.coverCaption}
							</Text>
						) : null}
					</View>
				) : null}
				{article.outline.length > 1 ? (
					<Contents
						outline={article.outline}
						onPick={(index) =>
							scrollRef.current?.scrollTo({
								y: textTop.current + CARD_INSET + (headingTops.current[index] ?? 0) - 12,
								animated: true,
							})
						}
					/>
				) : null}
			</View>

			<View
				className="mx-4 mt-5 rounded-3xl border border-border bg-card p-5"
				onLayout={({ nativeEvent: { layout } }) => {
					textTop.current = layout.y;
					setTextEnd(layout.y + layout.height);
				}}
			>
				<RichText
					blocks={article.blocks}
					onHeadingLayout={(index, y) => {
						headingTops.current[index] = y;
					}}
				/>
			</View>

			<View className="px-4">
				{finished ? <BlogSurpriz documentId={blog.documentId} /> : null}
				<ApplyIt blog={blog} pageSlug={page.slug} />
				<BlogShare url={`${SITE_ORIGIN}/sayfalar/${page.slug}/${blog.slug}`} title={blog.title} />
				<View className="mt-6 flex-row gap-4 rounded-3xl border border-border bg-card p-5">
					<BrandMark size={44} />
					<View className="flex-1">
						<Text className="text-xs font-semibold text-muted-foreground">Yayıncı</Text>
						<Text className="mt-0.5 font-display text-lg tracking-tight text-foreground">
							KetaLearn
						</Text>
						<Text className="mt-1 text-sm leading-5 text-muted-foreground">
							5–12. sınıf öğrencileri için ücretsiz dersler, deneme sınavları ve rehber yazılar
							hazırlayan eğitim platformu.
						</Text>
					</View>
				</View>
				<MorePosts blog={blog} pageSlug={page.slug} />
			</View>
		</ScrollView>
	);
}

function Meta({ icon: Icon, text }: Readonly<{ icon: LucideIcon; text: string }>) {
	const colors = useThemeColors();
	return (
		<View className="flex-row items-center gap-1.5">
			<Icon size={15} color={colors.mutedForeground} />
			<Text className="text-sm text-muted-foreground">{text}</Text>
		</View>
	);
}

/** The post's headings, folded until asked for; a tap goes to one. */
function Contents({
	outline,
	onPick,
}: Readonly<{
	outline: ReturnType<typeof buildArticle>['outline'];
	onPick: (index: number) => void;
}>) {
	const colors = useThemeColors();
	const [open, setOpen] = useState(false);
	const Chevron = open ? ChevronUp : ChevronDown;
	return (
		<View className="mt-5 rounded-2xl border border-border bg-card">
			<Pressable
				testID="blog-contents"
				onPress={() => setOpen((value) => !value)}
				accessibilityRole="button"
				accessibilityState={{ expanded: open }}
				className="min-h-12 flex-row items-center gap-2 px-4 active:opacity-70"
			>
				<Text className="flex-1 font-semibold text-foreground">İçindekiler</Text>
				<Text className="text-sm text-muted-foreground">{outline.length} bölüm</Text>
				<Chevron size={18} color={colors.mutedForeground} />
			</Pressable>
			{open ? (
				<View className="border-t border-border px-4 py-2">
					{outline.map((heading) => (
						<Pressable
							key={heading.index}
							onPress={() => onPick(heading.index)}
							accessibilityRole="link"
							className={cn(
								'min-h-11 justify-center py-1.5 active:opacity-70',
								heading.sub && 'pl-4',
							)}
						>
							<Text
								className={cn(
									'text-sm leading-5',
									heading.sub ? 'text-muted-foreground' : 'font-medium text-foreground',
								)}
							>
								{heading.text}
							</Text>
						</Pressable>
					))}
				</View>
			) : null}
		</View>
	);
}

const LINK_ICONS: Record<BlogLink['tur'], LucideIcon> = {
	hesaplama: Calculator,
	deneme: ClipboardCheck,
	yazili: FileText,
};

/** Under a post: the calculator, exam and written-exam page on its subject. */
function ApplyIt({ blog, pageSlug }: Readonly<{ blog: ApiBlog; pageSlug: string }>) {
	const router = useRouter();
	const colors = useThemeColors();
	const { data: denemeler } = useAsync(getDenemeler);
	return (
		<View className="mt-8">
			<SectionHeading title="Okuduğunu uygula" />
			<View className="gap-2">
				{blogLinks(blog, pageSlug, denemeler ?? []).map((link) => {
					const Icon = LINK_ICONS[link.tur];
					return (
						<Pressable
							key={link.tur}
							onPress={() => router.push(appHref(link.href))}
							accessibilityRole="link"
							className="flex-row items-center gap-3 rounded-2xl border border-border bg-card p-4 active:bg-muted"
						>
							<View className="size-11 items-center justify-center rounded-2xl bg-secondary">
								<Icon size={20} color={colors.primary} />
							</View>
							<View className="flex-1">
								<Text className="text-xs font-semibold text-muted-foreground">{link.etiket}</Text>
								<Text className="mt-0.5 font-semibold text-foreground">{link.baslik}</Text>
								<Text className="mt-0.5 text-sm leading-5 text-muted-foreground">
									{link.aciklama}
								</Text>
							</View>
							<ArrowRight size={18} color={colors.mutedForeground} />
						</Pressable>
					);
				})}
			</View>
		</View>
	);
}

function MorePosts({ blog, pageSlug }: Readonly<{ blog: ApiBlog; pageSlug: string }>) {
	const router = useRouter();
	const { data } = useAsync(() => getMorePosts(blog, pageSlug), [blog.documentId, pageSlug]);
	if (!data?.length) return null;
	return (
		<View className="mt-8">
			<SectionHeading
				eyebrow="Okumaya devam et"
				title="Sıradaki yazılar"
				actionLabel="Tüm yazılar"
				onAction={() => router.push(appHref(`/sayfalar/${pageSlug}`))}
			/>
			{data.map((post) => (
				<BlogCard
					key={post.documentId}
					blog={post}
					onPress={() => router.push(appHref(`/sayfalar/${pageSlug}/${post.slug}`))}
				/>
			))}
		</View>
	);
}
