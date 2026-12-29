import { View } from 'react-native';
import { Image } from '@/components/ui/image';
import { type Media, resolveMedia } from '@/lib/deneme';

export function MediaImage({ media, className }: Readonly<{ media: Media; className?: string }>) {
	const resolved = resolveMedia(media);
	if (!resolved?.url) return null;
	return (
		<View className={className}>
			<Image
				source={{ uri: resolved.url }}
				accessibilityLabel={resolved.alt}
				contentFit="contain"
				style={{
					width: '100%',
					aspectRatio: (resolved.width ?? 800) / (resolved.height ?? 450),
					borderRadius: 8,
				}}
			/>
		</View>
	);
}
