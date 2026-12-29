import { Pressable, Text, View } from 'react-native';
import { selectionFeedback } from '@/lib/haptics';
import { cn } from '@/lib/utils';

export type ChipOption = { value: string; label: string };

/** A labelled row of one-tap choices, wrapping over several lines. */
export function FilterChips({
	label,
	options,
	value,
	onChange,
	testID,
}: Readonly<{
	label: string;
	options: ChipOption[];
	value: string;
	onChange: (value: string) => void;
	/** Prefix of each chip's testID. */
	testID?: string;
}>) {
	return (
		<View className="gap-2">
			<Text className="text-sm font-semibold text-muted-foreground">{label}</Text>
			<View
				accessibilityRole="radiogroup"
				accessibilityLabel={label}
				className="flex-row flex-wrap gap-2"
			>
				{options.map((option) => {
					const active = option.value === value;
					return (
						<Pressable
							key={option.value}
							testID={testID ? `${testID}-${option.value || 'all'}` : undefined}
							onPress={() => {
								if (!active) selectionFeedback();
								onChange(option.value);
							}}
							accessibilityRole="radio"
							accessibilityState={{ checked: active }}
							aria-checked={active}
							className={cn(
								'rounded-full border px-4 py-2',
								active
									? 'border-primary bg-primary'
									: 'border-transparent bg-secondary active:bg-primary/10',
							)}
						>
							<Text
								className={cn(
									'text-sm font-semibold',
									active ? 'text-primary-foreground' : 'text-secondary-foreground',
								)}
							>
								{option.label}
							</Text>
						</Pressable>
					);
				})}
			</View>
		</View>
	);
}
