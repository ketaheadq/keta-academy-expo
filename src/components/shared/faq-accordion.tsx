import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';

export type FaqItem = { question: string; answer: string };

/** Questions that open one at a time; `initialOpen` is the one shown open at first. */
export function FaqAccordion({
	items,
	initialOpen = -1,
}: Readonly<{
	items: FaqItem[];
	initialOpen?: number;
}>) {
	const colors = useThemeColors();
	const [openIndex, setOpenIndex] = useState(initialOpen);

	return (
		<View className="gap-3">
			{items.map((item, index) => {
				const open = openIndex === index;
				return (
					<View
						key={item.question}
						className={cn(
							'overflow-hidden rounded-2xl border bg-card',
							open ? 'border-primary' : 'border-input',
						)}
					>
						<Pressable
							accessibilityRole="button"
							accessibilityState={{ expanded: open }}
							onPress={() => setOpenIndex(open ? -1 : index)}
							className="flex-row items-center justify-between gap-3 p-4 active:bg-muted"
						>
							<Text className="flex-1 text-sm font-semibold text-foreground">{item.question}</Text>
							{open ? (
								<ChevronUp size={18} color={colors.primary} />
							) : (
								<ChevronDown size={18} color={colors.mutedForeground} />
							)}
						</Pressable>
						{open ? (
							<View className="border-t border-border px-4 py-3">
								<Text className="text-sm leading-relaxed text-muted-foreground">{item.answer}</Text>
							</View>
						) : null}
					</View>
				);
			})}
		</View>
	);
}
