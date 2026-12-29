import { Eye, EyeOff } from 'lucide-react-native';
import { type ComponentRef, type ReactNode, type Ref, type RefObject, useState } from 'react';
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

/** A mounted text field, as a ref holds it. */
export type FieldRef = ComponentRef<typeof TextInput>;

/**
 * A labelled text field; the label is also what a screen reader says. A password field gets an
 * eye button that shows what was typed. With `next`, the keyboard's key says "next" and moves the
 * cursor to that field, with the keyboard staying up.
 */
export function Field({
	label,
	hint,
	className,
	ref,
	next,
	secureTextEntry,
	...input
}: Readonly<
	{
		label: string;
		hint?: string;
		ref?: Ref<FieldRef>;
		next?: RefObject<FieldRef | null>;
	} & TextInputProps
>) {
	const colors = useThemeColors();
	const [shown, setShown] = useState(false);
	const EyeIcon = shown ? EyeOff : Eye;
	return (
		<View className="gap-1.5">
			<Text className="text-sm font-semibold text-foreground">{label}</Text>
			<View className="justify-center">
				<TextInput
					ref={ref}
					accessibilityLabel={label}
					placeholderTextColor={colors.mutedForeground}
					selectionColor={colors.primary}
					secureTextEntry={secureTextEntry && !shown}
					className={cn(
						'min-h-12 rounded-xl border border-input bg-background px-4 text-base text-foreground',
						input.multiline && 'min-h-28 py-3',
						input.editable === false && 'opacity-50',
						secureTextEntry && 'pr-13',
						className,
					)}
					textAlignVertical={input.multiline ? 'top' : 'center'}
					{...(next
						? {
								returnKeyType: 'next',
								submitBehavior: 'submit',
								onSubmitEditing: () => next.current?.focus(),
							}
						: null)}
					{...input}
				/>
				{secureTextEntry ? (
					<Pressable
						onPress={() => setShown((now) => !now)}
						accessibilityRole="button"
						accessibilityLabel={shown ? `${label}: gizle` : `${label}: göster`}
						className="absolute right-1.5 size-10 items-center justify-center rounded-lg active:bg-muted"
					>
						<EyeIcon size={18} color={colors.mutedForeground} />
					</Pressable>
				) : null}
			</View>
			{hint ? <Text className="text-sm leading-5 text-muted-foreground">{hint}</Text> : null}
		</View>
	);
}

/**
 * Props for a scroll view that holds text fields: a tap on a button works while the keyboard is
 * up, the focused field stays above the keyboard on iOS, and a drag puts the keyboard away.
 * (Android resizes the window itself.)
 */
export const FORM_SCROLL = {
	keyboardShouldPersistTaps: 'handled',
	keyboardDismissMode: 'interactive',
	automaticallyAdjustKeyboardInsets: true,
} as const;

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
