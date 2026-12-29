import { PlayCircle } from 'lucide-react-native';
import { Pressable, Text } from 'react-native';
import { openExternalUrl } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';

/** Opens a question's or an exam's video solution on YouTube. */
export function VideoSolutionLink({
	url,
	label,
	primary = false,
	onOpen,
}: Readonly<{
	url: string;
	label: string;
	primary?: boolean;
	onOpen?: () => void;
}>) {
	const colors = useThemeColors();
	return (
		<Pressable
			onPress={() => {
				onOpen?.();
				openExternalUrl(url);
			}}
			accessibilityRole="link"
			accessibilityLabel={label}
			className={cn(
				'flex-row items-center justify-center gap-2 self-start rounded-full border px-4 py-2.5',
				primary
					? 'border-primary bg-primary active:bg-primary/90'
					: 'border-input bg-card active:bg-muted',
			)}
		>
			<PlayCircle size={16} color={primary ? colors.primaryForeground : colors.primary} />
			<Text
				className={cn(
					'text-sm font-semibold',
					primary ? 'text-primary-foreground' : 'text-foreground',
				)}
			>
				{label}
			</Text>
		</Pressable>
	);
}
