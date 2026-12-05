import { Link, Stack } from 'expo-router';
import { FileText } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { LoadingState } from '@/components/shared/states';
import { useAsync } from '@/hooks/use-async';
import { openExternalUrl } from '@/lib/routes';
import { getPrivacyPolicy } from '@/lib/strapi';
import { useThemeColors } from '@/lib/theme';
import { extractTextFromBlocks, formatDateTR } from '@/lib/utils';

export default function PrivacyPolicyScreen() {
	const { data, loading, error, reload } = useAsync(getPrivacyPolicy, []);
	const colors = useThemeColors();

	const paragraphs = extractTextFromBlocks(data?.text)
		.split('\n\n')
		.map((paragraph) => paragraph.trim())
		.filter(Boolean);

	let body: ReactNode;
	if (loading && !data) {
		body = <LoadingState />;
	} else if (error && !data) {
		body = (
			<View className="flex-1 items-center gap-3 px-8 py-20">
				<Text className="text-center font-display text-lg tracking-tight text-foreground">
					Yükleme Hatası
				</Text>
				<Text className="text-center text-sm text-muted-foreground">
					Gizlilik politikası yüklenirken bir hata oluştu.
				</Text>
				<Pressable
					onPress={reload}
					className="mt-2 rounded-full bg-primary px-6 py-3 active:bg-primary/90"
				>
					<Text className="text-sm font-bold text-primary-foreground">Tekrar Dene</Text>
				</Pressable>
			</View>
		);
	} else {
		body = (
			<ScrollView className="flex-1" contentContainerStyle={{ padding: 20 }}>
				<View className="rounded-3xl border border-border bg-card p-5">
					<View className="mb-3 flex-row items-center gap-2">
						<FileText size={20} color={colors.primary} />
						<Text className="font-display text-lg tracking-tight text-card-foreground">
							Gizlilik Politikası
						</Text>
					</View>
					<Text className="mb-4 text-xs text-muted-foreground">
						Son güncelleme: {formatDateTR(data?.updatedAt)}
					</Text>
					{paragraphs.length > 0 ? (
						paragraphs.map((paragraph, index) => (
							<Text
								key={`paragraph-${index}`}
								className="mb-3 text-base leading-6 text-card-foreground"
							>
								{paragraph}
							</Text>
						))
					) : (
						<Text className="text-sm text-muted-foreground">
							Gizlilik politikası içeriği bulunamadı.
						</Text>
					)}
				</View>

				<Text className="mt-6 text-center text-sm text-muted-foreground">
					Sorularınız için{' '}
					<Text
						className="text-primary underline"
						onPress={() => openExternalUrl('mailto:destek@ketaacademy.com')}
					>
						destek@ketaacademy.com
					</Text>{' '}
					adresinden bize ulaşabilirsiniz.
				</Text>

				<Link href="/kayit-ol" className="mt-6 items-center active:opacity-70">
					<Text className="text-sm font-bold text-primary">Kayıt Sayfasına Dön</Text>
				</Link>
			</ScrollView>
		);
	}

	return (
		<View className="flex-1">
			<Stack.Screen options={{ title: 'Gizlilik Politikası' }} />
			{body}
		</View>
	);
}
