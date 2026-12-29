import { router } from 'expo-router';
import type * as React from 'react';
import { Alert, Linking, Text, type TextStyle, View } from 'react-native';
import { Image } from '@/components/ui/image';
import { type ApiBlock, mediaUrl } from '@/lib/api';
import { appHref, toAppRoute } from '@/lib/routes';
import { type AppTheme, CODE_FONT, useThemeColors } from '@/lib/theme';

type InlineChild = {
	type?: string;
	text?: string;
	url?: string;
	bold?: boolean;
	italic?: boolean;
	underline?: boolean;
	strikethrough?: boolean;
	code?: boolean;
	children?: InlineChild[];
};

function inlineStyle(child: InlineChild, colors: AppTheme): TextStyle {
	const decoration: string[] = [];
	if (child.underline) decoration.push('underline');
	if (child.strikethrough) decoration.push('line-through');

	return {
		...(child.bold ? { fontWeight: '700' } : null),
		...(child.italic ? { fontStyle: 'italic' } : null),
		...(decoration.length
			? { textDecorationLine: decoration.join(' ') as TextStyle['textDecorationLine'] }
			: null),
		...(child.code ? { fontFamily: 'monospace', backgroundColor: colors.muted } : null),
	};
}

function openLink(url: string) {
	const route = toAppRoute(
		!url.startsWith('//') && !/^[a-z][a-z\d+.-]*:/i.test(url) && !url.startsWith('/')
			? `/${url}`
			: url,
	);
	if (route?.startsWith('/') && !route.startsWith('//')) {
		router.push(appHref(route));
		return;
	}
	const target = route ?? url;
	try {
		const parsed = new URL(target);
		if (!['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol)) return;
		void Linking.openURL(target).catch(() => Alert.alert('Bağlantı açılamadı', target));
	} catch {
		Alert.alert('Bağlantı açılamadı', url);
	}
}

function renderInline(
	children: InlineChild[] | undefined,
	keyPrefix: string,
	colors: AppTheme,
): React.ReactNode[] {
	if (!Array.isArray(children)) return [];

	const nodes: React.ReactNode[] = [];
	children.forEach((child, index) => {
		const key = `${keyPrefix}-${index}`;
		if (child.type === 'link' && child.url) {
			const url = child.url;
			nodes.push(
				<Text
					key={key}
					style={[
						{ color: colors.primary, textDecorationLine: 'underline' },
						inlineStyle(child, colors),
					]}
					onPress={() => openLink(url)}
				>
					{renderInline(child.children as InlineChild[] | undefined, key, colors)}
				</Text>,
			);
			return;
		}
		if (Array.isArray(child.children) && child.children.length) {
			nodes.push(
				<Text key={key} style={inlineStyle(child, colors)}>
					{renderInline(child.children as InlineChild[], key, colors)}
				</Text>,
			);
			return;
		}
		nodes.push(
			<Text key={key} style={inlineStyle(child, colors)}>
				{child.text ?? ''}
			</Text>,
		);
	});
	return nodes;
}

const HEADING_CLASS: Record<number, string> = {
	1: 'font-display mb-3 text-2xl text-foreground tracking-tight',
	2: 'font-display mb-3 text-xl text-foreground tracking-tight',
	3: 'font-display mb-2 text-lg text-foreground tracking-tight',
	4: 'mb-2 font-semibold text-lg text-foreground',
	5: 'mb-2 font-semibold text-base text-foreground',
	6: 'mb-2 font-semibold text-sm text-foreground',
};

/** Told where each heading ends up, by its place in the blocks. */
type OnHeadingLayout = (index: number, y: number) => void;

function Block({
	block,
	index,
	onHeadingLayout,
}: Readonly<{ block: ApiBlock; index: number; onHeadingLayout?: OnHeadingLayout }>) {
	const colors = useThemeColors();
	const children = block.children as InlineChild[] | undefined;
	const key = `block-${index}`;

	switch (block.type) {
		case 'heading': {
			const level = typeof block.level === 'number' ? block.level : 2;
			return (
				<Text
					accessibilityRole="header"
					className={HEADING_CLASS[level] ?? HEADING_CLASS[2]}
					onLayout={({ nativeEvent }) => onHeadingLayout?.(index, nativeEvent.layout.y)}
				>
					{renderInline(children, key, colors)}
				</Text>
			);
		}

		case 'list': {
			const ordered = block.format === 'ordered';
			const items = (children ?? []).filter((child) => child.type === 'list-item');
			return (
				<View className="mb-4 gap-2">
					{items.map((item, itemIndex) => (
						<View key={`${key}-${itemIndex}`} className="flex-row gap-2">
							<Text className="text-base text-muted-foreground">
								{ordered ? `${itemIndex + 1}.` : '•'}
							</Text>
							<Text className="flex-1 text-base leading-6 text-muted-foreground">
								{renderInline(
									item.children as InlineChild[] | undefined,
									`${key}-${itemIndex}`,
									colors,
								)}
							</Text>
						</View>
					))}
				</View>
			);
		}

		case 'quote':
			return (
				<View className="mb-4 border-l-4 border-primary bg-muted py-2 pl-4">
					<Text className="text-base leading-6 text-muted-foreground italic">
						{renderInline(children, key, colors)}
					</Text>
				</View>
			);

		case 'code':
			return (
				<View className="mb-4 rounded-2xl border border-bone/10 bg-hero p-4">
					<Text className="text-sm text-hero-foreground" style={{ fontFamily: CODE_FONT }}>
						{renderInline(children, key, colors)}
					</Text>
				</View>
			);

		case 'image': {
			const image = block.image as
				| {
						url?: string;
						alternativeText?: string;
						width?: number;
						height?: number;
						caption?: string;
				  }
				| undefined;
			const src = mediaUrl(image?.url);
			if (!src) return null;
			return (
				<View className="mb-4">
					<Image
						source={{ uri: src }}
						accessibilityLabel={image?.alternativeText ?? ''}
						style={{ width: '100%', height: 200, borderRadius: 12 }}
					/>
					{image?.caption ? (
						<Text className="mt-2 text-center text-sm text-muted-foreground italic">
							{image.caption}
						</Text>
					) : null}
				</View>
			);
		}

		default:
			return (
				<Text className="mb-4 text-base leading-6 text-muted-foreground">
					{renderInline(children, key, colors)}
				</Text>
			);
	}
}

/**
 * Renders the API's rich-text blocks with native components, mirroring the web app's
 * `BlocksRenderer` configuration (paragraph, heading, list, quote, code, image, link).
 */
export function RichText({
	blocks,
	onHeadingLayout,
}: Readonly<{ blocks?: ApiBlock[] | null; onHeadingLayout?: OnHeadingLayout }>) {
	if (!blocks?.length) return null;
	return (
		<View>
			{blocks.map((block, index) => (
				<Block
					key={`block-${index}`}
					block={block}
					index={index}
					onHeadingLayout={onHeadingLayout}
				/>
			))}
		</View>
	);
}
