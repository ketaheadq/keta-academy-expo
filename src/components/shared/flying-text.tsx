import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle } from 'react-native-reanimated';
import Svg from 'react-native-svg';
import { useEntrance } from '@/components/shared/motion';
import { PenPath } from '@/components/shared/pen';
import { BRAND } from '@/lib/theme';
import { cn } from '@/lib/utils';

const FLY = Easing.bezierFn(0.16, 1, 0.3, 1);

/** Space above and below each word for the marks that stick out of its line. */
const ROOM = 8;

/** A centred heading whose words fly up into place one after another. */
export function FlyingText({
	text,
	underline,
	className,
}: Readonly<{
	text: string;
	/** The one word that gets a pen line under it once the heading has landed. */
	underline?: string;
	className?: string;
}>) {
	return (
		<View accessible accessibilityRole="header" accessibilityLabel={text} style={styles.words}>
			{text.split(' ').map((word, index) => (
				// The words of a heading never reorder, and the same word can appear twice.
				<Word
					key={`${index}-${word}`}
					word={word}
					index={index}
					underlined={word === underline}
					className={className}
				/>
			))}
		</View>
	);
}

function Word({
	word,
	index,
	underlined,
	className,
}: Readonly<{ word: string; index: number; underlined: boolean; className?: string }>) {
	const progress = useEntrance({ delay: index * 70, duration: 700, easing: FLY });
	const style = useAnimatedStyle(() => ({
		opacity: progress.value,
		transform: [{ translateY: (1 - progress.value) * 22 }],
	}));
	return (
		<Animated.View style={[styles.word, style]}>
			{underlined ? (
				<View pointerEvents="none" style={styles.line}>
					<Svg width="100%" height="100%" viewBox="0 0 100 10" preserveAspectRatio="none">
						<PenPath
							d="M2 6 C24 2 58 2 98 5"
							length={97}
							delay={900}
							duration={500}
							stroke={BRAND.lime}
							strokeWidth={5}
						/>
					</Svg>
				</View>
			) : null}
			<Text className={cn(className)} style={styles.text}>
				{word}
			</Text>
		</Animated.View>
	);
}

const styles = StyleSheet.create({
	words: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 8 },
	// Android cuts a text at its box, and a heading's tight lines are lower than its ç and ğ.
	word: { marginVertical: -ROOM },
	text: { paddingVertical: ROOM },
	line: { position: 'absolute', left: 0, right: 0, bottom: ROOM - 3, height: 8 },
});
