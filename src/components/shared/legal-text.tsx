import { Stack } from 'expo-router';
import { FileText } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { RichText } from '@/components/shared/rich-text';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { useAsync } from '@/hooks/use-async';
import { type ApiBlock, getContactPage } from '@/lib/api';
import { openExternalUrl } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import { formatDateTR } from '@/lib/utils';

/** A legal text from the panel (privacy policy, terms), with the address for questions. */
export function LegalText({
	title,
	load,
}: Readonly<{
	title: string;
	load: () => Promise<{ text?: ApiBlock[]; updatedAt?: string } | null>;
}>) {
	const colors = useThemeColors();
	const { data, loading, error, reload } = useAsync(load);
	const { data: contact } = useAsync(getContactPage);

	let body: ReactNode;
	if (loading && !data) {
		body = <LoadingState />;
	} else if (error && !data) {
		body = <ErrorState message={`${title} yüklenirken bir hata oluştu.`} onRetry={reload} />;
	} else {
		body = (
			<ScrollView className="flex-1" contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
				<View className="rounded-3xl border border-border bg-card p-5">
					<View className="mb-3 flex-row items-center gap-2">
						<FileText size={20} color={colors.primary} />
						<Text className="font-display text-lg tracking-tight text-card-foreground">
							{title}
						</Text>
					</View>
					<Text className="mb-4 text-xs text-muted-foreground">
						Son güncelleme: {formatDateTR(data?.updatedAt)}
					</Text>
					{data?.text?.length ? (
						<RichText blocks={data.text} />
					) : (
						<Text className="text-sm text-muted-foreground">{title} içeriği bulunamadı.</Text>
					)}
				</View>
				{contact?.email ? (
					<Text className="mt-6 text-center text-sm text-muted-foreground">
						Sorularınız için{' '}
						<Text
							className="text-primary underline"
							onPress={() => openExternalUrl(`mailto:${contact.email}`)}
						>
							{contact.email}
						</Text>{' '}
						adresinden bize ulaşabilirsiniz.
					</Text>
				) : null}
			</ScrollView>
		);
	}

	return (
		<View className="flex-1">
			<Stack.Screen options={{ title }} />
			{body}
		</View>
	);
}
