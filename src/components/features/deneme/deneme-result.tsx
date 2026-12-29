import { useRouter } from 'expo-router';
import { CheckCircle2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ReportRequestForm } from '@/components/features/deneme/report-request-form';
import { SampleReport } from '@/components/features/deneme/sample-report';
import { Reveal } from '@/components/shared/motion';
import { VideoSolutionLink } from '@/components/shared/video-solution-link';
import { trackDeneme } from '@/lib/analytics-events';
import { ANALIZ_MADDELERI, type DenemeDetail, type SonucOzeti } from '@/lib/deneme';
import { useThemeColors } from '@/lib/theme';
import { cn, formatNumberTR } from '@/lib/utils';

/** The finished exam: net at once, video solutions, then the offer of the detailed report. */
export function DenemeResult({
	deneme,
	result,
	onRestart,
}: Readonly<{
	deneme: DenemeDetail;
	result: SonucOzeti;
	onRestart: () => void;
}>) {
	const router = useRouter();
	const [choice, setChoice] = useState<'ask' | 'yes' | 'no'>('ask');
	const colors = useThemeColors();
	const hasMistakes = result.yanlis + result.bos > 0;
	const answer = (value: 'yes' | 'no') => {
		setChoice(value);
		trackDeneme('analiz_sorusu', deneme.baslik, { cevap: value === 'yes' ? 'evet' : 'hayir' });
	};

	return (
		<>
			<Reveal delay={70}>
				<View className="rounded-3xl border border-border bg-card p-5 shadow-sm shadow-black/5">
					<Text className="font-display text-xl tracking-tight text-foreground">Sonucun</Text>
					<View className="mt-4 flex-row gap-3">
						<ResultStat
							testID="exam-net"
							label="Net"
							value={formatNumberTR(result.net)}
							highlight
						/>
						<ResultStat label="Doğru" value={result.dogru} />
						<ResultStat label="Yanlış" value={result.yanlis} />
						<ResultStat label="Boş" value={result.bos} />
					</View>
				</View>
			</Reveal>

			<VideoSolutions deneme={deneme} result={result} />

			<Reveal delay={120}>
				<View className="rounded-2xl border border-primary/30 bg-primary/10 p-5">
					<Text className="font-display text-lg tracking-tight text-foreground">
						{hasMistakes
							? 'Çözümlerin ve analizin raporunda'
							: 'Geniş analiz raporunu ister misin?'}
					</Text>
					<Text className="mt-1 text-sm text-muted-foreground">
						{hasMistakes
							? 'Yanlış ve boş bıraktığın soruların doğru cevaplarını ve çözümlerini bu raporda bulursun. '
							: ''}
						Ücretsiz. Sonuçlarını konu konu gösteren PDF raporu açmak için ad ve telefon numarası
						istenir.
					</Text>
					<View className="mt-3 gap-1.5">
						{ANALIZ_MADDELERI.map((item) => (
							<View key={item} className="flex-row gap-2">
								<View className="mt-0.5 shrink-0">
									<CheckCircle2 size={16} color={colors.primary} />
								</View>
								<Text className="flex-1 text-sm text-foreground">{item}</Text>
							</View>
						))}
					</View>

					{choice === 'ask' ? (
						<View className="mt-5 gap-3">
							<Pressable
								onPress={() => answer('yes')}
								className="items-center rounded-full bg-primary px-6 py-3.5 active:bg-primary/90"
							>
								<Text className="text-sm font-bold text-primary-foreground">
									Evet, raporu istiyorum
								</Text>
							</Pressable>
							<Pressable
								onPress={() => answer('no')}
								className="items-center rounded-xl border border-input bg-card px-6 py-3.5 active:bg-muted"
							>
								<Text className="text-sm font-bold text-foreground">Hayır, teşekkürler</Text>
							</Pressable>
						</View>
					) : null}

					{choice === 'no' ? (
						<View className="mt-5 flex-row flex-wrap items-center gap-3">
							<Pressable
								onPress={() => router.push('/courses')}
								className="rounded-full bg-primary px-4 py-2.5 active:bg-primary/90"
							>
								<Text className="text-sm font-bold text-primary-foreground">Derslere göz at</Text>
							</Pressable>
							<Pressable
								onPress={() => router.push('/deneme-sinavlari')}
								className="active:opacity-70"
							>
								<Text className="text-sm text-muted-foreground underline">
									Başka bir deneme çöz
								</Text>
							</Pressable>
							<Pressable onPress={() => answer('yes')} className="active:opacity-70">
								<Text className="text-sm text-primary underline">
									Fikrimi değiştirdim, raporu istiyorum
								</Text>
							</Pressable>
						</View>
					) : null}
				</View>
			</Reveal>

			{choice === 'yes' ? (
				<ReportRequestForm deneme={deneme} result={result} kaynak="mobil-uygulama" />
			) : null}

			<Pressable
				testID="exam-restart"
				onPress={onRestart}
				accessibilityRole="button"
				className="items-center rounded-full border border-input bg-card px-6 py-3.5 active:bg-muted"
			>
				<Text className="text-sm font-bold text-foreground">Denemeyi yeniden çöz</Text>
			</Pressable>

			<SampleReport onOpen={() => trackDeneme('ornek_rapor_tiklama', deneme.baslik)} />
		</>
	);
}

function VideoSolutions({
	deneme,
	result,
}: Readonly<{ deneme: DenemeDetail; result: SonucOzeti }>) {
	const videos = result.videoCozumler;
	if (!videos || (!videos.deneme && !videos.sorular.length)) return null;
	const track = (soru: number | 'tumu') => trackDeneme('video_cozum', deneme.baslik, { soru });
	return (
		<View className="rounded-3xl border border-border bg-card p-5 shadow-sm shadow-black/5">
			<Text className="font-display text-lg tracking-tight text-foreground">Video çözümler</Text>
			<Text className="mt-1 text-sm text-muted-foreground">
				{videos.deneme
					? 'Soruların çözümünü videodan adım adım izle.'
					: 'İzlemek istediğin soruyu seç.'}
			</Text>
			<View className="mt-4 flex-row flex-wrap gap-2">
				{videos.deneme ? (
					<VideoSolutionLink
						url={videos.deneme}
						label="Videolu çözümü izle"
						primary
						onOpen={() => track('tumu')}
					/>
				) : null}
				{videos.sorular.map((video) => (
					<VideoSolutionLink
						key={video.no}
						url={video.url}
						label={`Soru ${video.no}`}
						onOpen={() => track(video.no)}
					/>
				))}
			</View>
		</View>
	);
}

function ResultStat({
	label,
	value,
	highlight,
	testID,
}: Readonly<{
	label: string;
	value: string | number;
	highlight?: boolean;
	testID?: string;
}>) {
	return (
		<View
			className={cn('flex-1 items-center rounded-xl p-3', highlight ? 'bg-primary' : 'bg-muted')}
		>
			<Text
				testID={testID}
				className={cn(
					'font-display text-lg tracking-tight',
					highlight ? 'text-primary-foreground' : 'text-foreground',
				)}
			>
				{value}
			</Text>
			<Text
				className={cn('text-xs', highlight ? 'text-primary-foreground' : 'text-muted-foreground')}
			>
				{label}
			</Text>
		</View>
	);
}
