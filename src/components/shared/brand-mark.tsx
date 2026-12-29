import { Image } from 'react-native';

const brandIcon = require('@/assets/images/icon.png');

export function BrandMark({
	size = 64,
	accessibilityLabel = 'KetaLearn logosu',
}: Readonly<{
	size?: number;
	accessibilityLabel?: string;
}>) {
	return (
		<Image
			source={brandIcon}
			accessibilityLabel={accessibilityLabel}
			accessibilityRole="image"
			resizeMode="contain"
			style={{ width: size, height: size, borderRadius: size * 0.23 }}
		/>
	);
}
