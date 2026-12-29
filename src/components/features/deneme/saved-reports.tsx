import { FileText, X } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { trackDeneme } from '@/lib/analytics-events';
import { raporUrl } from '@/lib/deneme';
import { openExternalUrl } from '@/lib/routes';
import { removeReport, type ShownReport, useSavedReports } from '@/lib/saved-reports';
import { useThemeColors } from '@/lib/theme';
import { formatDateTR, formatNumberTR } from '@/lib/utils';

export function OpenReportButton({
	raporKey,
	denemeBaslik,
	yer,
}: Readonly<{
	raporKey: string;
	denemeBaslik: string;
	/** Where the button is, for the usage statistics. */
	yer: string;
}>) {
	const colors = useThemeColors();
	return (
		<Pressable
			onPress={() => {
				trackDeneme('rapor_ac_tiklama', denemeBaslik, { yer });
				openExternalUrl(raporUrl(raporKey));
			}}
			accessibilityRole="link"
			accessibilityLabel={`${denemeBaslik} raporunu aç`}
			className="flex-row items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 active:bg-primary/90"
		>
			<FileText size={16} color={colors.primaryForeground} />
			<Text className="text-sm font-semibold text-primary-foreground">Raporu aç</Text>
		</Pressable>
	);
}

function ReportRow({ report }: Readonly<{ report: ShownReport }>) {
	const colors = useThemeColors();
	return (
		<View className="gap-3 rounded-2xl border border-border bg-card p-4">
			<View className="flex-row items-start gap-2">
				<View className="flex-1">
					<Text className="font-semibold text-foreground" numberOfLines={2}>
						{report.denemeBaslik}
					</Text>
					<Text className="mt-1 text-sm text-muted-foreground">
						{formatNumberTR(report.net)} net · {report.soruSayisi} soru ·{' '}
						{formatDateTR(report.tarih, true)}
					</Text>
				</View>
				{report.hesapta ? null : (
					<Pressable
						onPress={() => void removeReport(report.raporKey)}
						accessibilityRole="button"
						accessibilityLabel={`${report.denemeBaslik} raporunu bu listeden kaldır`}
						hitSlop={8}
						className="rounded-full p-1.5 active:bg-muted"
					>
						<X size={16} color={colors.mutedForeground} />
					</Pressable>
				)}
			</View>
			<OpenReportButton
				raporKey={report.raporKey}
				denemeBaslik={report.denemeBaslik}
				yer="anasayfa"
			/>
		</View>
	);
}

/** Home screen: the exam reports received on this device or saved to the account. */
export function SavedReportsSection() {
	const colors = useThemeColors();
	const reports = useSavedReports();
	if (!reports.length) return null;
	return (
		<View className="mx-5 mb-10 rounded-[22px] border border-primary/20 bg-accent/15 p-4">
			<View className="flex-row items-center gap-2">
				<FileText size={20} color={colors.primary} />
				<Text className="font-display text-lg tracking-tight text-foreground">
					{reports.length === 1 ? 'Deneme raporun hazır' : 'Deneme raporların'}
				</Text>
			</View>
			<View className="mt-3 gap-2">
				{reports.map((report) => (
					<ReportRow key={report.raporKey} report={report} />
				))}
			</View>
			<Text className="mt-3 text-xs leading-4 text-muted-foreground">
				{reports.some((report) => report.hesapta)
					? 'Hesabına kayıtlı raporlar her cihazda burada görünür.'
					: 'Bu liste yalnızca bu cihazda saklanır. Kaldırmak raporu silmez; linkini kaydettiysen açmaya devam eder. Giriş yaparak çözdüğün denemelerin raporları hesabına kaydedilir.'}
			</Text>
		</View>
	);
}

/** Exam intro: tells a returning student they already have a report for this exam. */
export function SavedReportNotice({ denemeSlug }: Readonly<{ denemeSlug: string }>) {
	const report = useSavedReports().find((saved) => saved.denemeSlug === denemeSlug);
	if (!report) return null;
	return (
		<View className="gap-3 rounded-2xl border border-primary/20 bg-accent/15 p-4">
			<Text className="text-sm leading-5 text-foreground">
				Bu denemeyi {formatDateTR(report.tarih, true)} tarihinde çözdün:{' '}
				<Text className="font-bold">{formatNumberTR(report.net)} net</Text>. Raporun hazır.
			</Text>
			<OpenReportButton
				raporKey={report.raporKey}
				denemeBaslik={report.denemeBaslik}
				yer="deneme"
			/>
		</View>
	);
}
