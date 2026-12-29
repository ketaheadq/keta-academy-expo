import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

/** One block of the settings screen: a heading, a line of context and its controls. */
export function SettingsSection({
	title,
	description,
	children,
}: Readonly<{ title: string; description?: string; children: ReactNode }>) {
	return (
		<View className="gap-4 rounded-3xl border border-border bg-card p-5">
			<View className="gap-1">
				<Text
					accessibilityRole="header"
					className="font-display text-lg tracking-tight text-foreground"
				>
					{title}
				</Text>
				{description ? (
					<Text className="text-sm leading-5 text-muted-foreground">{description}</Text>
				) : null}
			</View>
			{children}
		</View>
	);
}
