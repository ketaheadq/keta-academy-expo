import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';

export function ConsentCheckbox({
	checked,
	onToggle,
	label,
	muted = false,
	children,
}: Readonly<{
	checked: boolean;
	onToggle: () => void;
	label: string;
	muted?: boolean;
	children: ReactNode;
}>) {
	const colors = useThemeColors();
	return (
		<Pressable
			accessibilityRole="checkbox"
			accessibilityLabel={label}
			accessibilityState={{ checked }}
			aria-checked={checked}
			onPress={onToggle}
			className="flex-row items-start gap-2.5"
		>
			<View
				className={cn(
					'mt-0.5 size-5 shrink-0 items-center justify-center rounded border-2',
					checked ? 'border-primary bg-primary' : 'border-input bg-card',
				)}
			>
				{checked ? <Check size={14} color={colors.primaryForeground} strokeWidth={3} /> : null}
			</View>
			<Text
				className={cn(
					'flex-1 text-sm leading-5',
					muted ? 'text-muted-foreground' : 'text-foreground',
				)}
			>
				{children}
			</Text>
		</Pressable>
	);
}
