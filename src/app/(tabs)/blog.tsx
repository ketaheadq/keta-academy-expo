import { useRouter } from 'expo-router';
import { useScrollToTop } from 'expo-router/react-navigation';
import { BookText } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { BlogCard } from '@/components/shared/cards/blog-card';
import { SearchField } from '@/components/shared/search-field';
import { CardSkeletonList } from '@/components/shared/skeleton';
import { EmptyState } from '@/components/shared/states';
import { type ApiBlog, getBlogs } from '@/lib/api';
import { invalidateRequestCache } from '@/lib/request-cache';
import { useThemeColors } from '@/lib/theme';
import { normalizeTurkish } from '@/lib/utils';

export default function BlogScreen() {
	const router = useRouter();
	const colors = useThemeColors();
	const [blogs, setBlogs] = useState<ApiBlog[]>([]);
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const [failed, setFailed] = useState(false);
	const [query, setQuery] = useState('');
	const listRef = useRef<FlatList<ApiBlog>>(null);
	// Tapping the active tab again scrolls back to the top.
	useScrollToTop(listRef);

	/** Fetches the list; every state update happens once the answer is in. */
	const load = useCallback(
		() =>
			getBlogs()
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
		if (!needle) return blogs;
		return blogs.filter((blog) =>
			normalizeTurkish(`${blog.title} ${blog.category ?? ''}`).includes(needle),
		);
	}, [blogs, query]);

	const searching = query.trim().length > 0;

	return (
		<FlatList
			ref={listRef}
			testID="blog-list"
			className="flex-1"
			data={loading ? [] : filtered}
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
					{loading || failed ? null : (
						<Text testID="blog-count" className="text-sm text-muted-foreground">
							{searching ? `${filtered.length} / ${blogs.length} yazı` : `${blogs.length} yazı`}
						</Text>
					)}
				</View>
			}
			ListEmptyComponent={
				<BlogListEmpty
					loading={loading}
					failed={failed}
					searching={searching}
					onRetry={retry}
					onClear={() => setQuery('')}
				/>
			}
			renderItem={({ item }) => (
				<BlogCard
					blog={item}
					onPress={() => {
						const pageSlug = item.page?.slug;
						if (pageSlug) router.push(`/sayfalar/${pageSlug}/${item.slug}`);
						else router.push('/sayfalar');
					}}
				/>
			)}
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
				description="Aramana uyan yazı yok."
				actionLabel="Aramayı temizle"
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
