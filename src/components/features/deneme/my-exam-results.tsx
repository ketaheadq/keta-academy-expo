import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { OpenReportButton } from '@/components/features/deneme/saved-reports';
import { SectionHeading } from '@/components/shared/states';
import { useAsync } from '@/hooks/use-async';
import { getMyDenemeResults, type MyDenemeResult } from '@/lib/deneme';
import { formatDateTR, formatNumberTR } from '@/lib/utils';

function ResultRow({ result }: Readonly<{ result: MyDenemeResult }>) {
	const router = useRouter();
	const { denemeSlug, rapor } = result;
	return (
		<View className="gap-3 rounded-2xl border border-border bg-card p-4">
			<Pressable
				disabled={!denemeSlug}
				onPress={() => router.push(`/deneme-sinavlari/${denemeSlug}`)}
				accessibilityRole={denemeSlug ? 'link' : undefined}
				className="active:opacity-70"
			>
				<Text className="font-semibold text-foreground">{result.denemeBaslik}</Text>
				<Text className="mt-1 text-sm leading-relaxed text-muted-foreground">
					<Text className="font-semibold text-foreground">{formatNumberTR(result.net)} net</Text> ·{' '}
					{result.dogru} doğru, {result.yanlis} yanlış, {result.bos} boş ·{' '}
					{formatDateTR(result.tarih, true)}
				</Text>
			</Pressable>
			{rapor ? (
				<OpenReportButton
					raporKey={rapor.raporAnahtari}
					denemeBaslik={result.denemeBaslik}
					yer="derslerim"
				/>
			) : null}
		</View>
	);
}

/** "Derslerim": the exams the member solved while signed in, newest first, with their reports. */
export function MyExamResults({ jwt }: Readonly<{ jwt: string }>) {
	const router = useRouter();
	const { data, loading, error, reload } = useAsync(() => getMyDenemeResults(jwt), [jwt]);
	if (loading && !data) return null;
	return (
		<View className="mt-6">
			<SectionHeading
				eyebrow="Performans arşivi"
				title="Deneme sonuçlarım"
				description="Çözdüğün sınavlar ve hazırlanan analiz raporları."
			/>
			{error ? (
				<Pressable onPress={reload} accessibilityRole="button" className="active:opacity-70">
					<Text className="text-sm text-muted-foreground">
						Deneme sonuçların yüklenemedi.{' '}
						<Text className="font-semibold text-primary">Tekrar dene</Text>
					</Text>
				</Pressable>
			) : null}
			{!error && !data?.length ? (
				<View className="items-start gap-3">
					<Text className="text-sm leading-relaxed text-muted-foreground">
						Henüz deneme çözmedin. Giriş yapmışken çözdüğün denemeler ve raporları burada görünür.
					</Text>
					<Pressable
						onPress={() => router.push('/deneme-sinavlari')}
						accessibilityRole="button"
						className="rounded-full bg-primary px-6 py-3 active:bg-primary/90"
					>
						<Text className="text-sm font-bold text-primary-foreground">Ücretsiz deneme çöz</Text>
					</Pressable>
				</View>
			) : null}
			<View className="gap-3">
				{(data ?? []).map((result) => (
					<ResultRow key={`${result.denemeSlug}-${result.tarih}`} result={result} />
				))}
			</View>
		</View>
	);
}
