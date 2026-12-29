import type { ReactNode } from 'react';
import {
	ActivityIndicator,
	Pressable,
	Text,
	TextInput,
	type TextInputProps,
	View,
} from 'react-native';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';

/** A labelled text field; the label is also what a screen reader says. */
export function Field({
	label,
	hint,
	className,
	...input
}: Readonly<{ label: string; hint?: string } & TextInputProps>) {
	const colors = useThemeColors();
	return (
		<View className="gap-1.5">
			<Text className="text-sm font-semibold text-foreground">{label}</Text>
			<TextInput
				accessibilityLabel={label}
				placeholderTextColor={colors.mutedForeground}
				className={cn(
					'min-h-12 rounded-xl border border-input bg-background px-4 text-base text-foreground',
					input.multiline && 'min-h-28 py-3',
					input.editable === false && 'opacity-50',
					className,
				)}
				textAlignVertical={input.multiline ? 'top' : 'center'}
				{...input}
			/>
			{hint ? <Text className="text-sm leading-5 text-muted-foreground">{hint}</Text> : null}
		</View>
	);
}

/** Field props for an e-mail address. */
export const EMAIL_INPUT = {
	autoCapitalize: 'none',
	autoCorrect: false,
	autoComplete: 'email',
	keyboardType: 'email-address',
	textContentType: 'emailAddress',
} as const satisfies TextInputProps;

/** Field props for the password the account has now, and for one being chosen. */
export const PASSWORD_INPUT = {
	secureTextEntry: true,
	autoCapitalize: 'none',
	autoCorrect: false,
	autoComplete: 'current-password',
	textContentType: 'password',
} as const satisfies TextInputProps;
export const NEW_PASSWORD_INPUT = {
	...PASSWORD_INPUT,
	autoComplete: 'new-password',
	textContentType: 'newPassword',
} as const satisfies TextInputProps;

/** A form's button, with a spinner while it works. */
export function FormButton({
	label,
	onPress,
	busy = false,
	disabled = false,
	outline = false,
	icon,
	testID,
}: Readonly<{
	label: string;
	onPress: () => void;
	busy?: boolean;
	disabled?: boolean;
	outline?: boolean;
	icon?: ReactNode;
	testID?: string;
}>) {
	const colors = useThemeColors();
	const blocked = busy || disabled;
	return (
		<Pressable
			testID={testID}
			onPress={onPress}
			disabled={blocked}
			accessibilityRole="button"
			accessibilityState={{ busy, disabled: blocked }}
			className={cn(
				'flex-row items-center justify-center gap-2 rounded-full px-6 py-3.5 disabled:opacity-50',
				outline ? 'border border-input bg-card active:bg-muted' : 'bg-primary active:bg-primary/90',
			)}
		>
			{busy ? (
				<ActivityIndicator
					size="small"
					color={outline ? colors.primary : colors.primaryForeground}
				/>
			) : (
				icon
			)}
			<Text
				className={cn('text-sm font-bold', outline ? 'text-foreground' : 'text-primary-foreground')}
			>
				{label}
			</Text>
		</Pressable>
	);
}

/** How a form's last try ended; read aloud when it appears. */
export function FormMessage({
	text,
	tone = 'error',
}: Readonly<{ text: string | null; tone?: 'error' | 'success' }>) {
	if (!text) return null;
	return (
		<Text
			accessibilityRole="alert"
			accessibilityLiveRegion="polite"
			className={cn('text-sm', tone === 'error' ? 'text-destructive' : 'font-medium text-success')}
		>
			{text}
		</Text>
	);
}
