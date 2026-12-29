import { Link, Stack, useRouter } from 'expo-router';
import { ChevronRight, Files } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { EmptyState, ErrorState, LoadingState, SectionHeading } from '@/components/shared/states';
import { useAsync } from '@/hooks/use-async';
import { getPageCategories } from '@/lib/api';
import { blogMinutes, getNewestBlogs } from '@/lib/blog';
import { appHref } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import { formatDateTR } from '@/lib/utils';

const RECENT_COUNT = 5;

export default function SayfalarScreen() {
	const { data, loading, error, reload } = useAsync(getPageCategories, []);
	const colors = useThemeColors();

	return (
		<View className="flex-1">
			<Stack.Screen options={{ title: 'Tüm Sayfalar' }} />
			{loading ? <LoadingState /> : null}
			{!loading && error ? <ErrorState message={error} onRetry={reload} /> : null}
			{!loading && !error && !data?.length ? (
				<EmptyState
					icon={Files}
					title="Sayfa bulunamadı"
					description="Henüz yayınlanmış sayfa yok."
				/>
			) : null}
			{!loading && !error && data?.length ? (
				<ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
					<Text className="mb-6 font-display text-xl tracking-tight text-foreground">
						Tüm Sayfalar
					</Text>
					<View className="gap-6">
						{data.map((category) => (
							<View key={category.id} className="rounded-3xl border border-border bg-card p-4">
								<Text className="mb-3 text-lg font-bold text-foreground">{category.title}</Text>
								<View className="gap-2">
									{category.pages.map((page) => (
										<Link key={page.id} href={`/sayfalar/${page.slug}`} asChild>
											<Pressable
												accessibilityRole="link"
												className="flex-row items-center justify-between gap-2 rounded-xl border border-input bg-card p-3 active:bg-muted"
											>
												<View className="flex-1">
													<Text className="font-medium text-foreground">{page.title}</Text>
													<Text className="mt-1 text-sm text-muted-foreground">
														Tür: {page.pageType}
													</Text>
												</View>
												<ChevronRight size={18} color={colors.mutedForeground} />
											</Pressable>
										</Link>
									))}
								</View>
							</View>
						))}
						<RecentPosts />
					</View>
				</ScrollView>
			) : null}
		</View>
	);
}

/** The newest posts; every post is on the blog tab. */
function RecentPosts() {
	const router = useRouter();
	const colors = useThemeColors();
	const { data } = useAsync(getNewestBlogs);
	const posts = (data ?? []).filter((post) => post.page?.slug).slice(0, RECENT_COUNT);
	if (!posts.length) return null;
	return (
		<View>
			<SectionHeading
				eyebrow="Yeni eklenenler"
				title="Son yazılar"
				actionLabel="Tüm yazılar"
				onAction={() => router.push('/blog')}
			/>
			<View className="gap-2">
				{posts.map((post) => (
					<Pressable
						key={post.documentId}
						onPress={() => router.push(appHref(`/sayfalar/${post.page?.slug}/${post.slug}`))}
						accessibilityRole="link"
						className="flex-row items-center justify-between gap-2 rounded-xl border border-input bg-card p-3 active:bg-muted"
					>
						<View className="flex-1">
							<Text className="font-medium text-foreground" numberOfLines={2}>
								{post.title}
							</Text>
							<Text className="mt-1 text-sm text-muted-foreground">
								{formatDateTR(post.publishedAt, true)} · {blogMinutes(post)} dk okuma
							</Text>
						</View>
						<ChevronRight size={18} color={colors.mutedForeground} />
					</Pressable>
				))}
			</View>
		</View>
	);
}
