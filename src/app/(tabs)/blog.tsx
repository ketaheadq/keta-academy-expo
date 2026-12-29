import { useRouter } from 'expo-router';
import { useScrollToTop } from 'expo-router/react-navigation';
import { BookText } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { BlogCard } from '@/components/shared/cards/blog-card';
import { FilterChips } from '@/components/shared/filter-chips';
import { SearchField } from '@/components/shared/search-field';
import { CardSkeletonList } from '@/components/shared/skeleton';
import { EmptyState } from '@/components/shared/states';
import type { ApiBlog } from '@/lib/api';
import { blogExcerpt, getNewestBlogs } from '@/lib/blog';
import { invalidateRequestCache } from '@/lib/request-cache';
import { useThemeColors } from '@/lib/theme';
import { normalizeTurkish } from '@/lib/utils';

const ALL = 'Tümü';
const POPULAR = 'Popüler';
/** With fewer posts than this none of them is set apart. */
const FEATURED_FROM = 4;

/** A filter that matches every post, or none, would only add noise. */
function filtersFor(blogs: ApiBlog[]): string[] {
	const categories = [...new Set(blogs.flatMap((blog) => blog.category ?? []))];
	const popular = blogs.filter((blog) => blog.isPopular).length;
	return [
		...(popular > 0 && popular < blogs.length ? [POPULAR] : []),
		...(categories.length > 1 ? categories : []),
	];
}

export default function BlogScreen() {
	const router = useRouter();
	const colors = useThemeColors();
	const [blogs, setBlogs] = useState<ApiBlog[]>([]);
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const [failed, setFailed] = useState(false);
	const [query, setQuery] = useState('');
	const [filter, setFilter] = useState(ALL);
	const listRef = useRef<FlatList<ApiBlog>>(null);
	// Tapping the active tab again scrolls back to the top.
	useScrollToTop(listRef);

	/** Fetches the list; every state update happens once the answer is in. */
	const load = useCallback(
		() =>
			getNewestBlogs()
				.then(
					(result) => {
						setBlogs(result);
						setFailed(false);
					},
					() => setFailed(true),
				)
				.finally(() => setLoading(false)),
		[],
	);

	useEffect(() => {
		void load();
	}, [load]);

	const retry = useCallback(() => {
		setLoading(true);
		setFailed(false);
		void load();
	}, [load]);

	/** Pull to refresh: drop the cached answers so the list really reloads. */
	const refresh = useCallback(async () => {
		setRefreshing(true);
		invalidateRequestCache();
		await load();
		setRefreshing(false);
	}, [load]);

	const filtered = useMemo(() => {
		const needle = normalizeTurkish(query.trim());
		return blogs.filter((blog) => {
			if (filter === POPULAR && !blog.isPopular) return false;
			if (filter !== ALL && filter !== POPULAR && blog.category !== filter) return false;
			return (
				!needle ||
				normalizeTurkish(`${blog.title} ${blog.category ?? ''} ${blogExcerpt(blog)}`).includes(
					needle,
				)
			);
		});
	}, [blogs, query, filter]);

	const filters = useMemo(() => filtersFor(blogs), [blogs]);
	const searching = query.trim().length > 0 || filter !== ALL;
	// The newest popular post leads the list until the student looks for something.
	const featured =
		!loading && !searching && blogs.length >= FEATURED_FROM
			? (blogs.find((blog) => blog.isPopular) ?? blogs[0])
			: null;
	const clear = () => {
		setQuery('');
		setFilter(ALL);
	};
	const open = (blog: ApiBlog) => {
		const pageSlug = blog.page?.slug;
		if (pageSlug) router.push(`/sayfalar/${pageSlug}/${blog.slug}`);
		else router.push('/sayfalar');
	};

	return (
		<FlatList
			ref={listRef}
			testID="blog-list"
			className="flex-1"
			data={loading ? [] : filtered.filter((blog) => blog !== featured)}
			keyExtractor={(blog) => blog.documentId}
			contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
			keyboardShouldPersistTaps="handled"
			keyboardDismissMode="on-drag"
			refreshControl={
				<RefreshControl
					refreshing={refreshing}
					onRefresh={refresh}
					tintColor={colors.primary}
					colors={[colors.primary]}
					progressBackgroundColor={colors.card}
				/>
			}
			ListHeaderComponent={
				<View className="mb-4 gap-3">
					<SearchField
						testID="blog-search"
						value={query}
						onChangeText={setQuery}
						placeholder="Yazılarda ara…"
						accessibilityLabel="Blog yazılarında ara"
					/>
					{filters.length ? (
						<FilterChips
							label="Göster"
							testID="blog-filter"
							options={[ALL, ...filters].map((value) => ({ value, label: value }))}
							value={filter}
							onChange={setFilter}
						/>
					) : null}
					{loading || failed ? null : (
						<Text testID="blog-count" className="text-sm text-muted-foreground">
							{searching ? `${filtered.length} / ${blogs.length} yazı` : `${blogs.length} yazı`}
						</Text>
					)}
					{featured ? (
						<View>
							<Text className="mb-2 text-sm font-semibold text-primary">Öne çıkan yazı</Text>
							<BlogCard blog={featured} onPress={() => open(featured)} />
							<Text className="font-display text-lg tracking-tight text-foreground">
								Tüm yazılar
							</Text>
						</View>
					) : null}
				</View>
			}
			ListEmptyComponent={
				<BlogListEmpty
					loading={loading}
					failed={failed}
					searching={searching}
					onRetry={retry}
					onClear={clear}
				/>
			}
			renderItem={({ item }) => <BlogCard blog={item} onPress={() => open(item)} />}
		/>
	);
}

/** What the list shows instead of posts: loading, failed, nothing found or nothing published. */
function BlogListEmpty({
	loading,
	failed,
	searching,
	onRetry,
	onClear,
}: Readonly<{
	loading: boolean;
	failed: boolean;
	searching: boolean;
	onRetry: () => void;
	onClear: () => void;
}>) {
	if (loading) return <CardSkeletonList cover label="Blog yazıları yükleniyor" />;
	if (failed) {
		return (
			<EmptyState
				icon={BookText}
				title="Blog yazıları yüklenemedi"
				description="Lütfen bağlantını kontrol edip tekrar dene."
				actionLabel="Tekrar Dene"
				onAction={onRetry}
			/>
		);
	}
	if (searching) {
		return (
			<EmptyState
				icon={BookText}
				title="Blog yazısı bulunamadı"
				description="Başka bir kelime dene ya da filtreyi kaldır."
				actionLabel="Tüm yazıları göster"
				onAction={onClear}
			/>
		);
	}
	return (
		<EmptyState
			icon={BookText}
			title="Henüz yazı yok"
			description="Yeni yazılar eklendiğinde burada görünecek."
		/>
	);
}
