import { Link, router, Stack, useLocalSearchParams } from 'expo-router';
import { ChevronDown, ChevronRight, ChevronUp, School } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { AdmissionScoreTable } from '@/components/features/admission/admission-score-table';
import { BlogArticle } from '@/components/features/blog/blog-article';
import { VideoPage } from '@/components/features/video/video-page';
import { RichText } from '@/components/shared/rich-text';
import { EmptyState, ErrorState, LoadingState, SectionHeading } from '@/components/shared/states';
import { useAsync } from '@/hooks/use-async';
import {
	type ApiAdmissionScore,
	type ApiBlock,
	type ApiBlog,
	type ApiPage,
	type ApiVideo,
	getAdmissionScoreBySlug,
	getAdmissionScoreTableDataBySlug,
	getBlogBySlug,
	getPageBySlug,
	getVideoBySlug,
} from '@/lib/api';
import { useThemeColors } from '@/lib/theme';

type DetailData =
	| { kind: 'missing-page' }
	| {
			kind: 'admission';
			page: ApiPage;
			item: ApiAdmissionScore | null;
			tableData: string | null;
	  }
	| { kind: 'video'; page: ApiPage; item: ApiVideo | null }
	| { kind: 'blog'; page: ApiPage; item: ApiBlog | null }
	| { kind: 'unsupported'; page: ApiPage };

function buildPreviewBlocks(blocks: ApiBlock[]): ApiBlock[] {
	const preview: ApiBlock[] = [];
	for (const block of blocks) {
		if (block.type !== 'paragraph') {
			preview.push(block);
			continue;
		}
		const firstTextChild = block.children?.find((child) => child.text?.trim());
		const text = firstTextChild?.text ?? '';
		const match = /[.!?]+/.exec(text);
		if (firstTextChild && match && match.index < text.length - 1) {
			const truncated = text.slice(0, match.index + 1);
			preview.push({
				...block,
				children: block.children.map((child) =>
					child === firstTextChild ? { ...child, text: truncated } : child,
				),
			});
		} else {
			preview.push(block);
		}
		return preview;
	}
	return preview;
}

function ExpandableDetailsCard({ title, blocks }: Readonly<{ title: string; blocks: ApiBlock[] }>) {
	const [expanded, setExpanded] = useState(false);
	const colors = useThemeColors();
	const preview = useMemo(() => buildPreviewBlocks(blocks), [blocks]);
	const hasMore = JSON.stringify(preview) !== JSON.stringify(blocks);

	return (
		<View className="mb-6 rounded-3xl border border-border bg-card p-4">
			<View className="mb-2 flex-row items-center gap-2">
				<School size={18} color={colors.primary} />
				<Text className="text-lg font-bold text-card-foreground">{title}</Text>
			</View>
			<RichText blocks={expanded ? blocks : preview} />
			{hasMore ? (
				<Pressable
					accessibilityRole="button"
					accessibilityState={{ expanded }}
					onPress={() => setExpanded((prev) => !prev)}
					className="mt-3 flex-row items-center gap-1 self-start active:opacity-70"
				>
					<Text className="text-sm font-bold text-primary">
						{expanded ? 'Daha Az Göster' : 'Devamını Oku'}
					</Text>
					{expanded ? (
						<ChevronUp size={16} color={colors.primary} />
					) : (
						<ChevronDown size={16} color={colors.primary} />
					)}
				</Pressable>
			) : null}
		</View>
	);
}

function pageTitle(data: DetailData | null): string {
	if (!data || data.kind === 'missing-page') return 'Sayfa';
	if (data.kind === 'unsupported') return data.page.title;
	return data.item?.title ?? data.page.title;
}

function detailsTitle(item: ApiAdmissionScore): string {
	if (item.university) return 'Okul Detayları';
	return item.department ? 'Bölüm Detayları' : 'Genel Detaylar';
}

function LoadFailed({ what, onRetry }: Readonly<{ what: string; onRetry: () => void }>) {
	return (
		<ErrorState
			message={`${what} verisi yüklenirken bir hata oluştu. Lütfen daha sonra tekrar deneyin.`}
			onRetry={onRetry}
		/>
	);
}

function AdmissionDetail({
	item,
	tableData,
	slug,
}: Readonly<{ item: ApiAdmissionScore; tableData: string | null; slug: string }>) {
	const colors = useThemeColors();
	const detailsBlocks = item.university?.content ?? item.department?.content ?? item.content ?? [];
	return (
		<ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
			{detailsBlocks.length > 0 ? (
				<ExpandableDetailsCard title={detailsTitle(item)} blocks={detailsBlocks} />
			) : null}
			<AdmissionScoreTable title={item.title} csv={tableData} />
			{item.related_datas?.length ? (
				<View className="mt-8">
					<SectionHeading title="İlgili Sayfalar" />
					{item.related_datas.map((related) => (
						<Link key={related.id} href={`/sayfalar/${slug}/${related.slug}`} asChild>
							<Pressable
								accessibilityRole="link"
								className="mb-2 flex-row items-center justify-between gap-2 rounded-xl border border-input bg-card p-4 active:bg-muted"
							>
								<Text className="flex-1 font-medium text-foreground" numberOfLines={2}>
									{related.title}
								</Text>
								<ChevronRight size={18} color={colors.mutedForeground} />
							</Pressable>
						</Link>
					))}
				</View>
			) : null}
		</ScrollView>
	);
}

function DetailContent({
	data,
	slug,
	onRetry,
}: Readonly<{ data: DetailData | null; slug: string; onRetry: () => void }>) {
	switch (data?.kind) {
		case 'admission':
			return data.item ? (
				<AdmissionDetail item={data.item} tableData={data.tableData} slug={slug} />
			) : (
				<LoadFailed what={data.page.pageType} onRetry={onRetry} />
			);
		case 'video':
			return data.item ? (
				<ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
					<VideoPage video={data.item} />
				</ScrollView>
			) : (
				<LoadFailed what="Video" onRetry={onRetry} />
			);
		case 'blog':
			return data.item ? (
				<BlogArticle
					key={data.item.documentId}
					blog={data.item}
					page={data.item.page ?? data.page}
				/>
			) : (
				<LoadFailed what="Blog" onRetry={onRetry} />
			);
		case 'unsupported':
			return (
				<View className="items-center px-6 py-16">
					<Text className="text-center text-lg font-bold text-foreground">
						Desteklenmeyen sayfa türü
					</Text>
				</View>
			);
		default:
			return (
				<EmptyState
					title="Sayfa bulunamadı"
					actionLabel="Tüm sayfalar"
					onAction={() => router.replace('/sayfalar')}
				/>
			);
	}
}

export default function SayfaDetayScreen() {
	const { slug, subSlug } = useLocalSearchParams<{ slug: string; subSlug: string }>();

	const { data, loading, error, reload } = useAsync(async (): Promise<DetailData> => {
		const page = await getPageBySlug(slug);
		if (!page) return { kind: 'missing-page' };
		switch (page.pageType) {
			case 'Üniversite Taban Puanları':
			case 'Bölüm Taban Puanları': {
				const [item, tableData] = await Promise.all([
					getAdmissionScoreBySlug(subSlug),
					getAdmissionScoreTableDataBySlug(subSlug),
				]);
				return { kind: 'admission', page, item, tableData };
			}
			case 'Videolar':
				return { kind: 'video', page, item: await getVideoBySlug(subSlug) };
			case 'Bloglar':
				return { kind: 'blog', page, item: await getBlogBySlug(subSlug) };
			default:
				return { kind: 'unsupported', page };
		}
	}, [slug, subSlug]);

	return (
		<View className="flex-1">
			<Stack.Screen options={{ title: pageTitle(loading || error ? null : data) }} />
			{loading ? <LoadingState /> : null}
			{!loading && error ? <ErrorState message={error} onRetry={reload} /> : null}
			{loading || error ? null : <DetailContent data={data} slug={slug} onRetry={reload} />}
		</View>
	);
}
