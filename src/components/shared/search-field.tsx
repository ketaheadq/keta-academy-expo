import { Search, X } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, Pressable, TextInput, View } from 'react-native';
import { SHADOW_FLOAT } from '@/components/shared/fx';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';

/**
 * The app's one search box: a search icon, the field, and a clear button once there is text.
 * `lg` is the home hero's floating version; `default` sits at the top of a list.
 */
export function SearchField({
	value,
	onChangeText,
	onSubmit,
	placeholder,
	accessibilityLabel,
	size = 'default',
	className,
	testID,
}: Readonly<{
	value: string;
	onChangeText: (next: string) => void;
	onSubmit?: () => void;
	placeholder: string;
	accessibilityLabel: string;
	size?: 'default' | 'lg';
	className?: string;
	testID?: string;
}>) {
	const colors = useThemeColors();
	const [focused, setFocused] = useState(false);
	const large = size === 'lg';

	return (
		<View
			className={cn(
				'flex-row items-center border bg-card',
				large ? 'h-14 gap-3 rounded-2xl pr-2 pl-4' : 'h-12 gap-2.5 rounded-xl pr-1.5 pl-3.5',
				focused ? 'border-primary' : 'border-input',
				className,
			)}
			style={large ? SHADOW_FLOAT : undefined}
		>
			<Search size={large ? 20 : 18} color={focused ? colors.primary : colors.mutedForeground} />
			<TextInput
				testID={testID}
				value={value}
				onChangeText={onChangeText}
				onSubmitEditing={onSubmit}
				onFocus={() => setFocused(true)}
				onBlur={() => setFocused(false)}
				returnKeyType="search"
				autoCapitalize="none"
				autoCorrect={false}
				placeholder={placeholder}
				placeholderTextColor={colors.mutedForeground}
				selectionColor={colors.primary}
				accessibilityLabel={accessibilityLabel}
				className={cn(
					'h-full flex-1 text-foreground',
					large ? 'text-base' : 'text-[15px]',
					// The frame shows focus; the browser's own outline would double it.
					Platform.select({ web: 'outline-none' }),
				)}
			/>
			{value ? (
				<Pressable
					onPress={() => onChangeText('')}
					accessibilityRole="button"
					accessibilityLabel="Aramayı temizle"
					hitSlop={8}
					className="size-9 items-center justify-center rounded-full active:bg-muted"
				>
					<X size={16} color={colors.mutedForeground} />
				</Pressable>
			) : null}
		</View>
	);
}
