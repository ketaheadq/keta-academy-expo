import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import { ChevronLeft, ChevronRight, Clock, FileQuestion, Users } from 'lucide-react-native';
import {
	type ReactElement,
	type ReactNode,
	type Ref,
	type RefObject,
	useCallback,
	useEffect,
	useRef,
	useState,
} from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, {
	Easing,
	useAnimatedRef,
	useAnimatedStyle,
	useReducedMotion,
	useScrollOffset,
	useSharedValue,
	withDelay,
	withSequence,
	withTiming,
} from 'react-native-reanimated';
import { DenemeResult } from '@/components/features/deneme/deneme-result';
import { HataBildir } from '@/components/features/deneme/hata-bildir';
import {
	ARACLAR_BOYU,
	KalemYeri,
	KaralamaAraclari,
	KaralamaDugmesi,
	KaralamaKarti,
	type Kutu,
	karalamayiSil,
	type SikKutulari,
	useKaralama,
} from '@/components/features/deneme/karalama';
import { MediaImage } from '@/components/features/deneme/media-image';
import { SampleReport } from '@/components/features/deneme/sample-report';
import { SavedReportNotice } from '@/components/features/deneme/saved-reports';
import { FORM_SCROLL } from '@/components/shared/form';
import { Reveal } from '@/components/shared/motion';
import { PenRing } from '@/components/shared/pen';
import { PrintablePdfButton } from '@/components/shared/printable-pdf-button';
import { RichText } from '@/components/shared/rich-text';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { useAsync } from '@/hooks/use-async';
import { trackDeneme } from '@/lib/analytics-events';
import {
	DenemeApiError,
	type DenemeDetail,
	getDeneme,
	SINAV_TURU_LABEL,
	type SonucOzeti,
	submitDeneme,
} from '@/lib/deneme';
import { hesaplamaLinkFor } from '@/lib/exam-links';
import { selectionFeedback } from '@/lib/haptics';
import { appHref } from '@/lib/routes';
import { saveReport } from '@/lib/saved-reports';
import { secureStorage } from '@/lib/storage';
import { useThemeColors } from '@/lib/theme';
import { cn, formatClock, formatDateTR, formatNumberTR, generateUuid } from '@/lib/utils';
import { parseYazili, yaziliFullLabel, yaziliPath } from '@/lib/yazili';
import { useJWT } from '@/stores/auth-store';

type Stage = 'intro' | 'running' | 'result';

type ExamDraft = {
	oturumId: string;
	startedAt: number;
	current: number;
	answers: Record<number, string | null>;
};

// expo-secure-store rejects keys outside /^[\w.-]+$/, so the colon and
// percent-encoding that slugs used to need would throw on every read and write.
const storageSlug = (slug: string) => slug.replace(/[^\w.-]/g, '-');
const examDraftKey = (slug: string) => `deneme-draft-${storageSlug(slug)}`;
/** The finished sitting's result, so leaving the screen does not lose it. */
const examResultKey = (slug: string) => `deneme-sonuc-${storageSlug(slug)}`;
/** A sitting this young was started just now, not restored. */
const JUST_STARTED_MS = 2000;
const RESULT_MAX_AGE_MS = 24 * 60 * 60 * 1000;

function parseExamResult(value: string | null): SonucOzeti | null {
	try {
		const saved = JSON.parse(value ?? 'null') as { tarih?: number; sonuc?: SonucOzeti } | null;
		const fresh = Date.now() - (saved?.tarih ?? 0) < RESULT_MAX_AGE_MS;
		const sound =
			typeof saved?.sonuc?.sonucAnahtari === 'string' && typeof saved.sonuc.net === 'number';
		return fresh && sound ? (saved?.sonuc ?? null) : null;
	} catch {
		return null;
	}
}

/** A sitting in progress wins over the last finished one; what no longer fits is removed. */
async function restoreExam(slug: string, questionCount: number) {
	const [storedDraft, storedResult] = await Promise.all([
		secureStorage.getItem(examDraftKey(slug)),
		secureStorage.getItem(examResultKey(slug)),
	]);
	const draft = parseExamDraft(storedDraft, questionCount);
	const result = parseExamResult(storedResult);
	if (storedDraft && !draft) await secureStorage.removeItem(examDraftKey(slug));
	if (storedResult && !result) await secureStorage.removeItem(examResultKey(slug));
	return { draft, result };
}

function parseExamDraft(value: string | null, questionCount: number): ExamDraft | null {
	if (!value || !questionCount) return null;
	try {
		const draft = JSON.parse(value) as Partial<ExamDraft>;
		if (
			typeof draft.oturumId !== 'string' ||
			!draft.oturumId ||
			typeof draft.startedAt !== 'number' ||
			!Number.isFinite(draft.startedAt) ||
			typeof draft.current !== 'number' ||
			!Number.isInteger(draft.current) ||
			draft.current < 0 ||
			draft.current >= questionCount ||
			!draft.answers ||
			typeof draft.answers !== 'object' ||
			Array.isArray(draft.answers) ||
			!Object.values(draft.answers).every((answer) => answer === null || typeof answer === 'string')
		) {
			return null;
		}
		return draft as ExamDraft;
	} catch {
		return null;
	}
}

export default function DenemeScreen() {
	const { slug } = useLocalSearchParams<{ slug: string }>();
	const router = useRouter();
	const { data, loading, error, reload } = useAsync(() => getDeneme(slug), [slug]);

	if (loading) {
		return (
			<>
				<Stack.Screen options={{ title: 'Deneme Sınavları' }} />
				<LoadingState />
			</>
		);
	}

	if (error) {
		return (
			<>
				<Stack.Screen options={{ title: 'Deneme yüklenemedi' }} />
				<ErrorState message={error} onRetry={reload} />
			</>
		);
	}

	if (!data) {
		return (
			<>
				<Stack.Screen options={{ title: 'Deneme bulunamadı' }} />
				<View className="flex-1 items-center justify-center">
					<EmptyState
						title="Deneme bulunamadı"
						actionLabel="Deneme sınavlarına git"
						onAction={() => router.replace('/deneme-sinavlari')}
					/>
				</View>
			</>
		);
	}

	return <DenemeRunner deneme={data} />;
}

/** One member's or guest's sitting of an exam: restored, answered, timed and handed in. */
function useExamSitting(deneme: DenemeDetail) {
	const jwt = useJWT();
	const [oturumId, setOturumId] = useState(generateUuid);
	const [stage, setStage] = useState<Stage>('intro');
	const [startedAt, setStartedAt] = useState<number | null>(null);
	const [current, setCurrent] = useState(0);
	const [answers, setAnswers] = useState<Record<number, string | null>>({});
	const [result, setResult] = useState<SonucOzeti | null>(null);
	const [submitting, setSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const total = deneme.sorular.length;
	// The exam whose saved draft has been looked at; until then the screen waits.
	const draftFor = `${deneme.slug}:${total}`;
	const [draftCheckedFor, setDraftCheckedFor] = useState<string | null>(null);
	const draftReady = draftCheckedFor === draftFor;
	const submittedRef = useRef(false);

	const limitSeconds = deneme.sureDakika * 60;

	useEffect(() => {
		trackDeneme('deneme_sayfasi_goruntuleme', deneme.baslik);
	}, [deneme.baslik]);

	useEffect(() => {
		let active = true;
		const checking = `${deneme.slug}:${total}`;
		void (async () => {
			try {
				const { draft, result: finished } = await restoreExam(deneme.slug, total);
				if (!active) return;
				if (draft) {
					setOturumId(draft.oturumId);
					setStartedAt(draft.startedAt);
					setCurrent(draft.current);
					setAnswers(draft.answers);
					setStage('running');
				} else if (finished) {
					setResult(finished);
					setStage('result');
				}
			} catch (error) {
				console.error('Failed to restore exam draft:', error);
			} finally {
				if (active) setDraftCheckedFor(checking);
			}
		})();
		return () => {
			active = false;
		};
	}, [deneme.slug, total]);

	useEffect(() => {
		if (!draftReady || stage !== 'running' || startedAt === null || result) return;
		void Promise.resolve(
			secureStorage.setItem(
				examDraftKey(deneme.slug),
				JSON.stringify({ oturumId, startedAt, current, answers } satisfies ExamDraft),
			),
		).catch((error) => console.error('Failed to save exam draft:', error));
	}, [answers, current, deneme.slug, draftReady, oturumId, result, stage, startedAt]);

	const finish = useCallback(async () => {
		if (startedAt === null || submittedRef.current) return;
		submittedRef.current = true;
		setSubmitting(true);
		setSubmitError(null);
		try {
			// Signed-in members get the result saved to their account.
			const response = await submitDeneme(
				deneme.slug,
				{
					cevaplar: answers,
					oturumId,
					sureSaniye: Math.min(limitSeconds, Math.floor((Date.now() - startedAt) / 1000)),
					kaynak: 'mobil-uygulama',
					utm: null,
				},
				jwt,
			);
			try {
				await secureStorage.removeItem(examDraftKey(deneme.slug));
				await secureStorage.setItem(
					examResultKey(deneme.slug),
					JSON.stringify({ tarih: Date.now(), sonuc: response }),
				);
			} catch (error) {
				console.error('Failed to store the exam result:', error);
			}
			// Keep the report's link on this device so the home screen can show it again later.
			void saveReport({
				raporKey: response.sonucAnahtari,
				denemeSlug: deneme.slug,
				denemeBaslik: deneme.baslik,
				net: response.net,
				soruSayisi: response.soruSayisi,
			});
			karalamayiSil(deneme.slug);
			setResult(response);
			setStage('result');
			trackDeneme('deneme_bitir', deneme.baslik, { net: response.net });
		} catch (error) {
			submittedRef.current = false;
			setSubmitError(
				error instanceof DenemeApiError ? error.message : 'Bağlantı sorunu, lütfen tekrar deneyin.',
			);
		} finally {
			setSubmitting(false);
		}
	}, [answers, deneme.baslik, deneme.slug, jwt, limitSeconds, oturumId, startedAt]);

	// Auto-submit when time runs out. A single timeout instead of a 1s tick keeps the
	// whole exam screen from re-rendering every second; only <ExamClock> ticks.
	useEffect(() => {
		if (stage !== 'running' || startedAt === null) return;
		// Already over (a restored draft): submit on the next tick, never inside the effect itself.
		const msLeft = Math.max(0, startedAt + limitSeconds * 1000 - Date.now());
		const timer = setTimeout(() => void finish(), msLeft);
		return () => clearTimeout(timer);
	}, [stage, startedAt, limitSeconds, finish]);

	// An exam with no questions or no time cannot be sat (it would submit blank at once).
	const startable = total > 0 && limitSeconds > 0;

	const start = () => {
		if (!startable) return;
		submittedRef.current = false;
		setResult(null);
		setOturumId(generateUuid());
		setAnswers({});
		setCurrent(0);
		setSubmitError(null);
		karalamayiSil(deneme.slug);
		setStartedAt(Date.now());
		setStage('running');
		trackDeneme('deneme_baslat', deneme.baslik);
	};

	const restart = () => {
		submittedRef.current = false;
		setResult(null);
		setStartedAt(null);
		setStage('intro');
		void Promise.resolve(secureStorage.removeItem(examResultKey(deneme.slug))).catch((error) =>
			console.error('Failed to clear the exam result:', error),
		);
	};

	return {
		ready: draftReady,
		stage,
		result,
		startable,
		startedAt,
		limitSeconds,
		current,
		answers,
		submitting,
		submitError,
		start,
		restart,
		choose: (letter: string) => {
			if (submitting) return;
			setAnswers((prev) => ({ ...prev, [current]: prev[current] === letter ? null : letter }));
		},
		go: (index: number) => {
			if (!submitting) setCurrent(Math.min(total - 1, Math.max(0, index)));
		},
		/** The next blank question, else the first blank one before it, else simply the next. */
		goNext: () => {
			if (submitting) return;
			const blank = deneme.sorular
				.map((_, index) => index)
				.filter((index) => index !== current && !answers[index]);
			setCurrent(
				blank.find((index) => index > current) ?? blank[0] ?? Math.min(total - 1, current + 1),
			);
		},
		finish: () => void finish(),
	};
}

type ExamSitting = Readonly<ReturnType<typeof useExamSitting>>;

function DenemeRunner({ deneme }: Readonly<{ deneme: DenemeDetail }>) {
	const sitting = useExamSitting(deneme);
	const { stage, result } = sitting;

	if (!sitting.ready) {
		return (
			<>
				<Stack.Screen options={{ title: deneme.baslik }} />
				<LoadingState label="Sınav hazırlanıyor..." />
			</>
		);
	}

	const eyebrow = [SINAV_TURU_LABEL[deneme.sinavTuru], deneme.sinif?.title, deneme.ders?.title]
		.filter(Boolean)
		.join(' · ');

	const heading = (
		<Reveal delay={20} distance={10}>
			<View className="px-4 pt-4">
				<Text className="text-sm font-medium text-primary">{eyebrow}</Text>
				<Text className="mt-1 font-display text-xl tracking-tight text-foreground">
					{deneme.baslik}
				</Text>
				{deneme.aciklama ? (
					<Text className="mt-2 text-base leading-relaxed text-muted-foreground">
						{deneme.aciklama}
					</Text>
				) : null}
			</View>
		</Reveal>
	);

	return (
		<>
			<Stack.Screen options={{ title: deneme.baslik }} />
			{stage === 'intro' ? (
				<IntroStage
					deneme={deneme}
					heading={heading}
					startable={sitting.startable}
					onStart={sitting.start}
				/>
			) : null}
			{stage === 'running' ? (
				<RunningStage deneme={deneme} heading={heading} sitting={sitting} />
			) : null}
			{stage === 'result' && result ? (
				<ScrollView
					className="flex-1"
					contentContainerStyle={{ paddingBottom: 16 }}
					{...FORM_SCROLL}
				>
					{heading}
					<View className="gap-4 p-4">
						<DenemeResult deneme={deneme} result={result} onRestart={sitting.restart} />
						<Duzeltmeler deneme={deneme} />
						<RelatedLinks deneme={deneme} />
					</View>
				</ScrollView>
			) : null}
		</>
	);
}

function IntroStage({
	deneme,
	heading,
	startable,
	onStart,
}: Readonly<{
	deneme: DenemeDetail;
	heading: ReactElement;
	startable: boolean;
	onStart: () => void;
}>) {
	const router = useRouter();
	const startLabel = useJWT() ? 'Hemen başla' : 'Kayıt gerekmez, hemen başla';
	return (
		<ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 16 }}>
			{heading}
			<View className="gap-4 p-4">
				<SavedReportNotice denemeSlug={deneme.slug} />
				<Reveal delay={70}>
					<View className="rounded-3xl border border-border bg-card p-5 shadow-sm shadow-black/5">
						<View className="flex-row gap-3">
							<Stat icon={FileQuestion} value={`${deneme.soruSayisi}`} label="soru" />
							<Stat icon={Clock} value={`${deneme.sureDakika} dk`} label="süre" />
							{deneme.cozenSayisi !== null ? (
								<Stat
									icon={Users}
									value={formatNumberTR(deneme.cozenSayisi)}
									label="öğrenci çözdü"
								/>
							) : null}
						</View>
						{deneme.konular.length > 0 ? (
							<View className="mt-5">
								<Text className="mb-2 font-semibold text-foreground">Kapsadığı konular</Text>
								<View className="flex-row flex-wrap gap-2">
									{deneme.konular.map((konu) => (
										<View key={konu.slug} className="rounded-full bg-primary/10 px-3 py-1">
											<Text className="text-sm text-primary">{konu.ad}</Text>
										</View>
									))}
								</View>
							</View>
						) : null}
						<Pressable
							testID="exam-start"
							onPress={onStart}
							disabled={!startable}
							accessibilityRole="button"
							accessibilityState={{ disabled: !startable }}
							className="mt-6 mb-3 items-center rounded-full bg-primary px-6 py-3.5 active:bg-primary/90 disabled:opacity-50"
						>
							<Text className="text-sm font-bold text-primary-foreground">
								{startable ? startLabel : 'Sorular hazırlanıyor'}
							</Text>
						</Pressable>
						{startable ? (
							<PrintablePdfButton
								path={`denemeler/${encodeURIComponent(deneme.slug)}/pdf`}
								fileName={`ketalearn-${deneme.slug}.pdf`}
								label="Cevap anahtarlı PDF indir"
								onDownloaded={() => trackDeneme('pdf_indir', deneme.baslik)}
							/>
						) : null}
						<Text className="mt-3 text-sm text-muted-foreground">
							{startable
								? "Süre başla dediğinde başlar. Bitirince netin, çözümler ve konu raporun hemen açılır. Kâğıtta çözmek için PDF'i yazdır: cevap anahtarı son sayfada, üyelik gerekmez."
								: 'Bu denemenin soruları henüz eklenmedi. Kısa süre sonra yeniden bak.'}
						</Text>
						{startable ? (
							<Text className="mt-3 text-sm font-medium text-foreground">
								Öğrenci raporunu veliye WhatsApp'tan gönderebilir.
							</Text>
						) : null}
						{startable ? (
							<Text className="mt-3 text-xs leading-4 text-muted-foreground">
								Rapordaki yorumları yapay zekâ yazar: ona cevapların ve sonuçların gider, adın ya da
								numaran gitmez.{' '}
								<Text
									accessibilityRole="link"
									className="underline"
									onPress={() => router.push('/gizlilik-politikasi')}
								>
									Gizlilik politikası
								</Text>
							</Text>
						) : null}
					</View>
				</Reveal>
				<SampleReport />
				<Duzeltmeler deneme={deneme} />
				<RelatedLinks deneme={deneme} />
			</View>
		</ScrollView>
	);
}

function RunningStage({
	deneme,
	heading,
	sitting,
}: Readonly<{ deneme: DenemeDetail; heading: ReactElement; sitting: ExamSitting }>) {
	const { answers, choose, current, limitSeconds, startedAt, submitting } = sitting;
	const question = deneme.sorular[current];
	const total = deneme.sorular.length;
	const answered = Object.values(answers).filter(Boolean).length;

	const karalama = useKaralama(deneme.slug);
	const karalamali = karalama.acik || Boolean(karalama.cizimler[current]?.length);
	const siklar = useRef<SikKutulari>(new Map());
	const scrollRef = useAnimatedRef<Animated.ScrollView>();
	const konum = useScrollOffset(scrollRef);
	const enCok = useSharedValue(0);
	const boylar = useRef({ icerik: 0, pencere: 0 });
	const olc = (boy: Partial<typeof boylar.current>) => {
		Object.assign(boylar.current, boy);
		enCok.value = Math.max(0, boylar.current.icerik - boylar.current.pencere);
	};

	/** The option just picked: only that one is circled in motion, not an old answer revisited. */
	const [yeniSecim, setYeniSecim] = useState<string | null>(null);
	/** The pen button shows what it does once, on the first question of an exam just started. */
	const [ipucu, setIpucu] = useState(
		() => startedAt !== null && Date.now() - startedAt < JUST_STARTED_MS,
	);
	const ipucuBitti = useCallback(() => setIpucu(false), []);
	// The card comes in from the side the student is moving to.
	const [gecis, setGecis] = useState<{ soru: number; from: 'below' | 'right' | 'left' }>({
		soru: current,
		from: 'below',
	});
	if (gecis.soru !== current) {
		setGecis({ soru: current, from: current > gecis.soru ? 'right' : 'left' });
		setYeniSecim(null);
		setIpucu(false);
	}

	const sec = (harf: string) => {
		selectionFeedback();
		setYeniSecim(harf);
		choose(harf);
	};

	return (
		<View className="flex-1">
			<Animated.ScrollView
				ref={scrollRef}
				style={{ flex: 1 }}
				contentContainerStyle={{ paddingBottom: karalama.acik ? ARACLAR_BOYU : 16 }}
				stickyHeaderIndices={[1]}
				pointerEvents={submitting ? 'none' : 'auto'}
				onLayout={(event) => olc({ pencere: event.nativeEvent.layout.height })}
				onContentSizeChange={(_, icerik) => olc({ icerik })}
				keyboardShouldPersistTaps="handled"
				automaticallyAdjustKeyboardInsets
			>
				{heading}
				<View className="flex-row items-center justify-between gap-3 border-b border-border bg-card px-4 py-3">
					<View className="flex-1 flex-row items-center gap-2">
						<Text className="text-sm font-semibold text-foreground">
							Soru {current + 1}/{total}
						</Text>
						<Text testID="exam-answered" className="text-sm text-muted-foreground">
							{answered} cevaplandı
						</Text>
					</View>
					{/* Keyed by the start time: a new attempt mounts a fresh clock with its own state. */}
					<ExamClock key={startedAt ?? 'idle'} startedAt={startedAt} limitSeconds={limitSeconds} />
				</View>

				{question ? (
					<View className="gap-4 p-4">
						<Reveal key={current} from={gecis.from} distance={gecis.from === 'below' ? 10 : 24}>
							<KaralamaKarti
								karalama={karalama}
								soru={current}
								siklar={siklar}
								// Tapping the picked option empties it; circling it again must not.
								onHalka={(harf) => {
									if (answers[current] !== harf) sec(harf);
								}}
								kaydirma={{ ref: scrollRef, konum, enCok }}
								className="rounded-3xl border border-border bg-card p-4 shadow-sm shadow-black/5"
							>
								<View className="flex-row items-center justify-between gap-3">
									<Text className="text-sm font-semibold text-muted-foreground">
										{question.no}. soru
									</Text>
									<KaralamaDugmesi karalama={karalama} ipucu={ipucu} onIpucuBitti={ipucuBitti} />
								</View>
								<View className="mt-3">
									<RichText blocks={question.metin} />
								</View>
								{question.gorsel ? <MediaImage media={question.gorsel} className="mt-1" /> : null}

								<KalemYeri acik={karalamali} />

								<View
									accessibilityRole="radiogroup"
									accessibilityLabel={`${current + 1}. soru seçenekleri`}
									className="mt-3 gap-2"
								>
									{question.secenekler.map((secenek) => (
										<ExamOption
											key={secenek.harf}
											secenek={secenek}
											selected={answers[current] === secenek.harf}
											picked={yeniSecim === secenek.harf}
											siklar={siklar}
											onPress={() => sec(secenek.harf)}
										/>
									))}
								</View>
								<Text className="mt-2 text-xs text-muted-foreground">
									{karalama.acik ? 'Daire içine aldığın şık seçilir. ' : ''}
									Seçili şıkka tekrar dokunursan soru boş kalır.
								</Text>

								<ExamNav total={total} sitting={sitting} />
							</KaralamaKarti>
						</Reveal>

						<HataBildir key={question.no} deneme={deneme} soruNo={question.no} />

						<ExamOverview deneme={deneme} answered={answered} sitting={sitting} />
					</View>
				) : null}
			</Animated.ScrollView>
			<KaralamaAraclari karalama={karalama} soru={current} />
		</View>
	);
}

function ExamOption({
	secenek,
	selected,
	picked,
	siklar,
	onPress,
}: Readonly<{
	secenek: DenemeDetail['sorular'][number]['secenekler'][number];
	selected: boolean;
	/** Picked just now, so its ring is drawn in motion. */
	picked: boolean;
	/** Where the letter and the answer are, for the pen that circles them. */
	siklar: RefObject<SikKutulari>;
	onPress: () => void;
}>) {
	const kaydet =
		(parca: 'harf' | 'cevap'): Ref<Kutu> =>
		(kutu) => {
			siklar.current.set(secenek.harf, { ...siklar.current.get(secenek.harf), [parca]: kutu });
		};
	return (
		<Pressable
			testID={`exam-option-${secenek.harf}`}
			accessibilityRole="radio"
			accessibilityLabel={`${secenek.harf}. ${secenek.metin}`}
			accessibilityState={{ checked: selected }}
			aria-checked={selected}
			onPress={onPress}
			className={cn(
				'flex-row items-start gap-3 rounded-xl border-2 p-3',
				selected ? 'border-primary bg-primary/10' : 'border-input bg-card active:bg-muted',
			)}
		>
			<View
				ref={kaydet('harf')}
				className={cn(
					'size-7 shrink-0 items-center justify-center rounded-full',
					selected ? 'bg-primary' : 'bg-muted',
				)}
			>
				<Text
					className={cn(
						'text-sm font-bold',
						selected ? 'text-primary-foreground' : 'text-foreground',
					)}
				>
					{secenek.harf}
				</Text>
				{selected ? <PenRing play={picked} /> : null}
			</View>
			<View ref={kaydet('cevap')} className="flex-1">
				<Text className="text-base leading-6 text-foreground">{secenek.metin}</Text>
				{secenek.gorsel ? <MediaImage media={secenek.gorsel} className="mt-2" /> : null}
			</View>
		</Pressable>
	);
}

/** Previous and next; the last question has the finish button instead of next. */
function ExamNav({ total, sitting }: Readonly<{ total: number; sitting: ExamSitting }>) {
	const colors = useThemeColors();
	const { current, finish, go, goNext, submitting } = sitting;
	return (
		<View className="mt-6 flex-row items-center justify-between gap-2">
			<Pressable
				testID="exam-prev"
				onPress={() => go(current - 1)}
				disabled={current === 0}
				className={cn(
					'flex-row items-center gap-1 rounded-xl border px-4 py-2.5',
					current === 0 ? 'border-border bg-muted' : 'border-input bg-card active:bg-muted',
				)}
			>
				<ChevronLeft size={16} color={current === 0 ? colors.mutedForeground : colors.foreground} />
				<Text
					className={cn(
						'text-sm font-semibold',
						current === 0 ? 'text-muted-foreground' : 'text-foreground',
					)}
				>
					Önceki
				</Text>
			</Pressable>
			{current < total - 1 ? (
				<Pressable
					testID="exam-next"
					onPress={goNext}
					className="flex-row items-center gap-1 rounded-full bg-primary px-4 py-2.5 active:bg-primary/90"
				>
					<Text className="text-sm font-semibold text-primary-foreground">Sonraki</Text>
					<ChevronRight size={16} color={colors.primaryForeground} />
				</Pressable>
			) : (
				<Pressable
					onPress={finish}
					disabled={submitting}
					className={cn(
						'rounded-xl px-4 py-2.5',
						submitting ? 'bg-muted' : 'bg-primary active:bg-primary/90',
					)}
				>
					<Text
						className={cn(
							'text-sm font-semibold',
							submitting ? 'text-muted-foreground' : 'text-primary-foreground',
						)}
					>
						{submitting ? 'Gönderiliyor...' : 'Sınavı bitir'}
					</Text>
				</Pressable>
			)}
		</View>
	);
}

/** Every question by number, how many are blank, and the finish button. */
function ExamOverview({
	deneme,
	answered,
	sitting,
}: Readonly<{ deneme: DenemeDetail; answered: number; sitting: ExamSitting }>) {
	const { answers, current, finish, go, submitError, submitting } = sitting;
	const total = deneme.sorular.length;
	return (
		<View className="rounded-3xl border border-border bg-card p-4 shadow-sm shadow-black/5">
			<View className="flex-row flex-wrap gap-2">
				{deneme.sorular.map((soru, index) => {
					const isAnswered = Boolean(answers[index]);
					const isCurrent = index === current;
					return (
						<Wave key={soru.no} index={index} play={answered === total}>
							<Pressable
								onPress={() => go(index)}
								accessibilityLabel={`${soru.no}. soru${isAnswered ? ', cevaplandı' : ''}`}
								className={cn(
									'size-9 items-center justify-center rounded-lg border-2',
									isAnswered ? 'border-primary bg-primary' : 'border-input bg-card',
									isCurrent && 'border-foreground',
								)}
							>
								<Text
									className={cn(
										'text-sm font-medium',
										isAnswered ? 'text-primary-foreground' : 'text-muted-foreground',
									)}
								>
									{soru.no}
								</Text>
							</Pressable>
						</Wave>
					);
				})}
			</View>
			<View className="mt-4 flex-row flex-wrap items-center justify-between gap-3">
				<Text className="text-sm text-muted-foreground">
					{total - answered > 0 ? `${total - answered} soru boş.` : 'Bütün sorular cevaplandı.'}
				</Text>
				<Pressable
					testID="exam-finish"
					onPress={finish}
					disabled={submitting}
					className={cn(
						'rounded-xl border border-input px-4 py-2.5',
						submitting ? 'bg-secondary' : 'bg-muted active:bg-primary/10',
					)}
				>
					<Text
						className={cn(
							'text-sm font-semibold',
							submitting ? 'text-muted-foreground' : 'text-foreground',
						)}
					>
						{submitting ? 'Gönderiliyor...' : 'Sınavı bitir'}
					</Text>
				</Pressable>
			</View>
			{submitError ? (
				<View className="mt-3 rounded-xl bg-destructive/10 p-3">
					<Text className="text-sm text-destructive">{submitError}</Text>
				</View>
			) : null}
		</View>
	);
}

/** The question numbers jump one after another when the last blank one is answered. */
function Wave({
	index,
	play,
	children,
}: Readonly<{ index: number; play: boolean; children: ReactNode }>) {
	const reduceMotion = useReducedMotion();
	const y = useSharedValue(0);
	useEffect(() => {
		if (!play || reduceMotion) return;
		const easing = Easing.inOut(Easing.ease);
		y.value = withDelay(
			index * 35,
			withSequence(
				withTiming(-7, { duration: 200, easing }),
				withTiming(0, { duration: 300, easing }),
			),
		);
	}, [index, play, reduceMotion, y]);
	const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
	return <Animated.View style={style}>{children}</Animated.View>;
}

/** What was put right in the questions after the exam came out. */
function Duzeltmeler({ deneme }: Readonly<{ deneme: DenemeDetail }>) {
	if (!deneme.duzeltmeler?.length) return null;
	return (
		<View className="gap-2 rounded-2xl border border-border p-5">
			<Text accessibilityRole="header" className="font-semibold text-foreground">
				Düzeltmeler
			</Text>
			{deneme.duzeltmeler.map((duzeltme) => (
				<Text
					key={`${duzeltme.tarih}-${duzeltme.soruNo}-${duzeltme.aciklama}`}
					className="text-sm leading-5 text-foreground"
				>
					<Text className="text-muted-foreground">{formatDateTR(duzeltme.tarih, true)}: </Text>
					{duzeltme.soruNo ? (
						<Text className="font-semibold">{duzeltme.soruNo}. soru. </Text>
					) : null}
					{duzeltme.aciklama}
				</Text>
			))}
		</View>
	);
}

/** Where to go from this exam: its yazılı page and the calculator that turns nets into points. */
function RelatedLinks({ deneme }: Readonly<{ deneme: DenemeDetail }>) {
	const router = useRouter();
	const yazili = parseYazili(deneme);
	const calculator = hesaplamaLinkFor(deneme.sinavTuru);
	if (!yazili && !calculator) return null;
	return (
		<View className="gap-3 px-1">
			{yazili ? (
				<Text className="text-sm leading-5 text-muted-foreground">
					Bu yazılının konularını ve diğer yazılıları görmek için{' '}
					<Text
						accessibilityRole="link"
						className="font-semibold text-foreground underline"
						onPress={() => router.push(appHref(yaziliPath(yazili)))}
					>
						{yaziliFullLabel(yazili)} soruları
					</Text>{' '}
					sayfasına bak.
				</Text>
			) : null}
			{calculator ? (
				<Text className="text-sm leading-5 text-muted-foreground">
					{calculator.before}{' '}
					<Text
						accessibilityRole="link"
						className="font-semibold text-foreground underline"
						onPress={() => router.push(appHref(calculator.path))}
					>
						{calculator.label}
					</Text>{' '}
					aracını kullanabilirsin.
				</Text>
			) : null}
		</View>
	);
}

function remainingSeconds(startedAt: number | null, limitSeconds: number) {
	if (startedAt === null) return limitSeconds;
	return Math.max(0, limitSeconds - Math.floor((Date.now() - startedAt) / 1000));
}

/** Owns the 1s tick so only this badge re-renders while the exam runs. */
function ExamClock({
	startedAt,
	limitSeconds,
}: Readonly<{
	startedAt: number | null;
	limitSeconds: number;
}>) {
	const colors = useThemeColors();
	const [remaining, setRemaining] = useState(() => remainingSeconds(startedAt, limitSeconds));

	useEffect(() => {
		if (startedAt === null) return;
		const timer = setInterval(() => {
			const next = remainingSeconds(startedAt, limitSeconds);
			setRemaining(next);
			if (next === 0) clearInterval(timer);
		}, 1000);
		return () => clearInterval(timer);
	}, [startedAt, limitSeconds]);

	const urgent = remaining <= 60;
	return (
		<View
			className={cn(
				'flex-row items-center gap-1 rounded-full px-3 py-1',
				urgent ? 'bg-destructive/10' : 'bg-primary/10',
			)}
		>
			<Clock size={14} color={urgent ? colors.destructive : colors.primary} />
			<Text
				className={cn(
					'font-mono text-sm font-semibold',
					urgent ? 'text-destructive' : 'text-primary',
				)}
			>
				{formatClock(remaining)}
			</Text>
		</View>
	);
}

function Stat({
	icon: Icon,
	value,
	label,
}: Readonly<{ icon: LucideIcon; value: string; label: string }>) {
	const colors = useThemeColors();
	return (
		<View className="flex-1 items-center rounded-xl bg-muted p-3">
			<Icon size={16} color={colors.primary} />
			<Text className="mt-1 text-lg font-bold text-foreground">{value}</Text>
			<Text className="text-center text-xs text-muted-foreground">{label}</Text>
		</View>
	);
}
