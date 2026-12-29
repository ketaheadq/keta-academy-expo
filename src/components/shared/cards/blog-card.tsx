import { ArrowRight, Calendar, FileText } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { Image } from '@/components/ui/image';
import { type ApiBlog, mediaUrl } from '@/lib/api';
import { blogExcerpt, blogMinutes } from '@/lib/blog';
import { useThemeColors } from '@/lib/theme';
import { formatDateTR } from '@/lib/utils';

export function BlogCard({ blog, onPress }: Readonly<{ blog: ApiBlog; onPress: () => void }>) {
	const colors = useThemeColors();
	const imageUri = mediaUrl(blog.image?.url);
	const preview = blogExcerpt(blog);

	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel={`${blog.title}. Yazıyı oku`}
			className="mb-4 overflow-hidden rounded-3xl border border-border bg-card active:bg-muted"
		>
			{imageUri ? (
				<View>
					<Image
						source={{ uri: imageUri }}
						className="h-44 w-full bg-muted"
						accessibilityLabel={blog.image?.alternativeText || blog.title}
					/>
					<View className="absolute top-2 left-2 flex-row items-center gap-1 rounded-full bg-black/60 px-2.5 py-1">
						<Calendar size={11} color="#ffffff" />
						<Text className="text-xs font-medium text-white">{formatDateTR(blog.publishedAt)}</Text>
					</View>
					{blog.category ? (
						<View className="absolute top-2 right-2 rounded-full bg-primary px-2.5 py-1">
							<Text className="text-xs font-medium text-primary-foreground">{blog.category}</Text>
						</View>
					) : null}
				</View>
			) : (
				<View className="h-44 w-full items-center justify-center bg-muted">
					<FileText size={28} color={colors.mutedForeground} />
				</View>
			)}
			<View className="p-4">
				<Text
					className="font-display text-[17px] leading-snug tracking-tight text-card-foreground"
					numberOfLines={2}
				>
					{blog.title}
				</Text>
				{preview ? (
					<Text className="mt-1.5 text-sm leading-relaxed text-muted-foreground" numberOfLines={3}>
						{preview}
					</Text>
				) : null}
				<Text className="mt-2 text-xs font-medium text-muted-foreground">
					{blogMinutes(blog)} dk okuma
				</Text>
				<View className="mt-3 flex-row items-center justify-center gap-2 rounded-full bg-primary py-3">
					<Text className="text-sm font-bold text-primary-foreground">Yazıyı oku</Text>
					<ArrowRight size={16} color={colors.primaryForeground} />
				</View>
			</View>
		</Pressable>
	);
}
