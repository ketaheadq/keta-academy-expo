import { Check } from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';
import { Console, SHADOW_FLOAT } from '@/components/shared/fx';
import { Bump } from '@/components/shared/motion';
import { selectionFeedback } from '@/lib/haptics';
import { sayiTemizle } from '@/lib/hesaplama/girdi';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';

/** A labelled number box. `alan` names it for tests: `hesap-<alan>`. */
export function SayiAlani({
	alan,
	label,
	erisimEtiketi,
	value,
	onChange,
	max,
	ondalik = false,
	placeholder = '0',
	invalid = false,
	gizliEtiket = false,
	className,
}: Readonly<{
	alan: string;
	label: string;
	/** Read by screen readers instead of `label` when the label alone is ambiguous. */
	erisimEtiketi?: string;
	value: string;
	onChange: (value: string) => void;
	max: number;
	ondalik?: boolean;
	placeholder?: string;
	invalid?: boolean;
	gizliEtiket?: boolean;
	className?: string;
}>) {
	const colors = useThemeColors();
	const [focused, setFocused] = useState(false);
	const kesirPayi = ondalik ? 3 : 0;
	return (
		<View className={cn('min-w-0 gap-1.5', className)}>
			{gizliEtiket ? null : (
				<Text className="text-xs font-semibold text-muted-foreground">{label}</Text>
			)}
			<TextInput
				testID={`hesap-${alan}`}
				accessibilityLabel={erisimEtiketi ?? label}
				aria-invalid={invalid}
				value={value}
				onChangeText={(text) => onChange(sayiTemizle(text, ondalik))}
				onFocus={() => setFocused(true)}
				onBlur={() => setFocused(false)}
				keyboardType={ondalik ? 'decimal-pad' : 'number-pad'}
				autoComplete="off"
				autoCorrect={false}
				maxLength={String(max).length + kesirPayi}
				placeholder={placeholder}
				placeholderTextColor={colors.mutedForeground}
				selectionColor={colors.primary}
				// Left-aligned on purpose: on Android a centred field keeps the drag to itself, and the
				// page can't be scrolled from it.
				className={cn(
					'h-12 rounded-xl border bg-background px-3 py-0 text-base text-foreground',
					focused ? 'border-primary' : 'border-input',
					invalid && 'border-destructive',
					Platform.select({ web: 'outline-none' }),
				)}
			/>
		</View>
	);
}

/** The result panel: the always-dark console with one big number and its explanation. */
export function SonucPaneli({
	etiket,
	deger,
	altBilgi,
	children,
}: Readonly<{ etiket: string; deger: string; altBilgi?: string; children?: ReactNode }>) {
	return (
		<Console contentClassName="p-5">
			<Text className="text-sm font-semibold text-bone/70">{etiket}</Text>
			<Bump value={deger}>
				<Text
					testID="hesap-sonuc"
					accessibilityLiveRegion="polite"
					className="mt-1 font-display-bold text-5xl tracking-tight text-bone"
				>
					{deger}
				</Text>
			</Bump>
			{altBilgi ? (
				<Text className="mt-2 text-sm leading-relaxed text-bone/80">{altBilgi}</Text>
			) : null}
			{children ? <View className="mt-5">{children}</View> : null}
		</Console>
	);
}

/** A smaller figure inside the result panel, half its width. */
export function SonucKutusu({
	etiket,
	deger,
	ek,
}: Readonly<{ etiket: string; deger: string; ek?: string }>) {
	return (
		<View className="flex-1 rounded-2xl bg-white/5 p-3">
			<Text className="text-sm text-bone/70">{etiket}</Text>
			<Text className="font-display text-xl text-bone">
				{deger}
				{ek ? <Text className="text-sm text-bone/60"> {ek}</Text> : null}
			</Text>
		</View>
	);
}

/** "Tahmini puan: 312,4" inside the result panel. */
export function SonucSatiri({
	etiket,
	deger,
	ek,
}: Readonly<{ etiket: string; deger: string; ek?: string }>) {
	return (
		<Text className="text-sm leading-relaxed text-bone/90">
			{etiket}: <Text className="font-bold">{deger}</Text>
			{ek}
		</Text>
	);
}

export function KartKutusu({
	children,
	className,
}: Readonly<{ children: ReactNode; className?: string }>) {
	return (
		<View
			className={cn('rounded-3xl border border-border bg-card p-4', className)}
			style={SHADOW_FLOAT}
		>
			{children}
		</View>
	);
}

export function KartBasligi({ metin, ek }: Readonly<{ metin: string; ek?: string }>) {
	return (
		<Text
			accessibilityRole="header"
			className="font-display text-base tracking-tight text-foreground"
		>
			{metin}
			{ek ? <Text className="text-muted-foreground"> {ek}</Text> : null}
		</Text>
	);
}

export function KucukNot({ metin }: Readonly<{ metin: string }>) {
	return <Text className="text-xs leading-relaxed text-muted-foreground">{metin}</Text>;
}

export function HataMetni({ metin }: Readonly<{ metin: string }>) {
	return (
		<Text
			accessibilityRole="alert"
			accessibilityLiveRegion="polite"
			className="text-xs font-medium text-destructive"
		>
			{metin}
		</Text>
	);
}

export function OnayKutusu({
	alan,
	label,
	checked,
	onChange,
}: Readonly<{
	alan: string;
	label: string;
	checked: boolean;
	onChange: (checked: boolean) => void;
}>) {
	const colors = useThemeColors();
	return (
		<Pressable
			testID={`hesap-${alan}`}
			accessibilityRole="checkbox"
			accessibilityLabel={label}
			accessibilityState={{ checked }}
			aria-checked={checked}
			onPress={() => {
				selectionFeedback();
				onChange(!checked);
			}}
			className="min-h-11 flex-row items-center gap-3"
		>
			<View
				className={cn(
					'size-6 items-center justify-center rounded-md border',
					checked ? 'border-primary bg-primary' : 'border-input bg-background',
				)}
			>
				{checked ? <Check size={16} color={colors.primaryForeground} /> : null}
			</View>
			<Text className="flex-1 text-sm leading-snug text-foreground">{label}</Text>
		</Pressable>
	);
}

/** A pill for one choice: a radio in a group, or a checkbox when several can be on. */
export function SecimCipi({
	label,
	secili,
	onPress,
	rol = 'radio',
	testID,
}: Readonly<{
	label: string;
	secili: boolean;
	onPress: () => void;
	rol?: 'radio' | 'checkbox';
	testID?: string;
}>) {
	return (
		<Pressable
			testID={testID}
			accessibilityRole={rol}
			accessibilityState={{ checked: secili }}
			aria-checked={secili}
			onPress={() => {
				if (rol === 'checkbox' || !secili) selectionFeedback();
				onPress();
			}}
			className={cn(
				'rounded-full border px-4 py-2.5',
				secili ? 'border-primary bg-primary' : 'border-input bg-secondary active:bg-primary/10',
			)}
		>
			<Text
				className={cn(
					'text-sm font-semibold',
					secili ? 'text-primary-foreground' : 'text-secondary-foreground',
				)}
			>
				{label}
			</Text>
		</Pressable>
	);
}

/** One choice out of a few, as pills. */
export function SecimGrubu<T extends string>({
	alan,
	etiket,
	secenekler,
	deger,
	onChange,
}: Readonly<{
	alan: string;
	etiket: string;
	secenekler: readonly { deger: T; ad: string }[];
	deger: T;
	onChange: (deger: T) => void;
}>) {
	return (
		<View
			accessibilityRole="radiogroup"
			accessibilityLabel={etiket}
			className="flex-row flex-wrap gap-2"
		>
			{secenekler.map((secenek) => (
				<SecimCipi
					key={secenek.deger}
					testID={`hesap-${alan}-${secenek.deger}`}
					label={secenek.ad}
					secili={secenek.deger === deger}
					onPress={() => onChange(secenek.deger)}
				/>
			))}
		</View>
	);
}

/** A text-only action inside a card. */
export function MetinDugmesi({
	metin,
	onPress,
	rol = 'button',
	testID,
}: Readonly<{
	metin: string;
	onPress: () => void;
	rol?: 'button' | 'link';
	testID?: string;
}>) {
	return (
		<Pressable
			testID={testID}
			accessibilityRole={rol}
			onPress={onPress}
			hitSlop={8}
			className="self-start py-1.5 active:opacity-70"
		>
			<Text className="text-sm font-semibold text-primary underline">{metin}</Text>
		</Pressable>
	);
}
