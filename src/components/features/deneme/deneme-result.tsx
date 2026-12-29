import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Cevaplarin } from '@/components/features/deneme/cevaplarin';
import { HataBildir } from '@/components/features/deneme/hata-bildir';
import { KonuAnalizi } from '@/components/features/deneme/konu-analizi';
import { NumaraFormu } from '@/components/features/deneme/numara-formu';
import { RaporHazir } from '@/components/features/deneme/rapor-hazir';
import { SonucKartlari } from '@/components/features/deneme/sonuc-kartlari';
import { Kazanc, MisafirKazanci } from '@/components/features/puan/kazanc';
import { Reveal } from '@/components/shared/motion';
import { VideoSolutionLink } from '@/components/shared/video-solution-link';
import { trackDeneme } from '@/lib/analytics-events';
import type { DenemeDetail, SonucOzeti } from '@/lib/deneme';
import { denemeSayilir, PUAN } from '@/lib/puan';
import { useJWT } from '@/stores/auth-store';

/** The finished exam: net, topics, answers with solutions and the PDF report, all without a form. */
export function DenemeResult({
	deneme,
	result,
	onRestart,
}: Readonly<{
	deneme: DenemeDetail;
	result: SonucOzeti;
	onRestart: () => void;
}>) {
	const [askNumber, setAskNumber] = useState(true);

	return (
		<>
			<Reveal delay={70}>
				<View className="rounded-3xl border border-border bg-card p-5 shadow-sm shadow-black/5">
					<Text className="font-display text-xl tracking-tight text-foreground">Sonucun</Text>
					<SonucKartlari result={result} />
				</View>
			</Reveal>

			<DenemeKazanci result={result} />

			{result.konuSonuclari ? <KonuAnalizi konular={result.konuSonuclari} /> : null}

			{result.cevaplar ? (
				<Cevaplarin deneme={deneme} cevaplar={result.cevaplar} cozumler={result.cozumler} />
			) : null}

			<VideoSolutions deneme={deneme} result={result} />

			<View className="rounded-3xl border border-primary/30 bg-primary/10 p-5">
				<Text className="font-display text-lg tracking-tight text-foreground">Analiz raporun</Text>
				<Text className="mt-1 text-sm text-muted-foreground">
					Çözümler, çalışman gereken konular ve izleyebileceğin dersler tek bir PDF'te. Ücretsizdir,
					form doldurman gerekmez.
				</Text>
				<RaporHazir raporKey={result.sonucAnahtari} denemeBaslik={deneme.baslik} />
			</View>

			{askNumber ? (
				<NumaraFormu
					raporKey={result.sonucAnahtari}
					denemeBaslik={deneme.baslik}
					onLater={() => setAskNumber(false)}
				/>
			) : null}

			<Pressable
				testID="exam-restart"
				onPress={onRestart}
				accessibilityRole="button"
				className="items-center rounded-full border border-input bg-card px-6 py-3.5 active:bg-muted"
			>
				<Text className="text-sm font-bold text-foreground">Denemeyi yeniden çöz</Text>
			</Pressable>

			<HataBildir deneme={deneme} />
		</>
	);
}

/** The points of the sitting; a guest sees what an account would have earned. */
function DenemeKazanci({ result }: Readonly<{ result: SonucOzeti }>) {
	const jwt = useJWT();
	if (jwt) return <Kazanc puan={result.puan} />;
	if (!denemeSayilir(result.dogru + result.yanlis, result.soruSayisi)) return null;
	return <MisafirKazanci text={`Bu deneme üyelere ${PUAN.deneme} puan kazandırıyor.`} />;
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
