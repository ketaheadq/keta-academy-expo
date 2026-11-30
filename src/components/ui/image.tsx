import { Image as ExpoImage, type ImageProps as ExpoImageProps } from 'expo-image';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

/**
 * expo-image with Uniwind `className` support.
 *
 * Unlike React Native's `<Image>`, expo-image caches remote images in memory and on
 * disk, decodes off the main thread and downsamples to the rendered size, so lists of
 * course, blog and video thumbnails scroll smoother and reappear instantly.
 *
 * Sizing, borders and radius (`className` / `style`) go on a plain `View` frame and the
 * image fills it. Wrapping expo-image with `withUniwind` instead drops the `style` prop
 * on web whenever `className` is also set (e.g. `aspectRatio` collapsed images to 0px).
 */
export type ImageProps = Omit<ExpoImageProps, 'style'> & {
	className?: string;
	style?: StyleProp<ViewStyle>;
};

export function Image({
	className,
	style,
	cachePolicy = 'memory-disk',
	transition = 150,
	contentFit = 'cover',
	...props
}: ImageProps) {
	return (
		<View className={className} style={[styles.frame, style]}>
			<ExpoImage
				cachePolicy={cachePolicy}
				transition={transition}
				contentFit={contentFit}
				style={StyleSheet.absoluteFill}
				{...props}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	frame: { overflow: 'hidden' },
});
