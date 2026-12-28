import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import {
	CheckCircle2,
	ChevronLeft,
	ChevronRight,
	Clock,
	FileQuestion,
	Users,
} from 'lucide-react-native';
import { type ReactElement, useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ReportRequestForm } from '@/components/features/deneme/report-request-form';
import { SampleReport } from '@/components/features/deneme/sample-report';
import { Reveal } from '@/components/shared/motion';
import { RichText } from '@/components/shared/rich-text';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { Image } from '@/components/ui/image';
import { useAsync } from '@/hooks/use-async';
import { trackDeneme } from '@/lib/analytics-events';
import {
	ANALIZ_MADDELERI,
	DenemeApiError,
	type DenemeDetail,
	getDeneme,
	type Media,
	resolveMedia,
	SINAV_TURU_LABEL,
	type SonucOzeti,
	submitDeneme,
} from '@/lib/deneme';
import { secureStorage } from '@/lib/storage';
import { useThemeColors } from '@/lib/theme';
import { cn, formatClock, formatNumberTR, generateUuid } from '@/lib/utils';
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
const examDraftKey = (slug: string) => `deneme-draft-${slug.replace(/[^\w.-]/g, '-')}`;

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

function DenemeRunner({ deneme }: { deneme: DenemeDetail }) {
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
		const key = examDraftKey(deneme.slug);
		const checking = `${deneme.slug}:${total}`;
		void (async () => {
			try {
				const stored = await secureStorage.getItem(key);
				const draft = parseExamDraft(stored, total);
				if (!active) return;
				if (draft) {
					setOturumId(draft.oturumId);
					setStartedAt(draft.startedAt);
					setCurrent(draft.current);
					setAnswers(draft.answers);
					setStage('running');
				} else if (stored) {
					await secureStorage.removeItem(key);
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
			const response = await submitDeneme(deneme.slug, {
				cevaplar: answers,
				oturumId,
				sureSaniye: Math.min(limitSeconds, Math.floor((Date.now() - startedAt) / 1000)),
				kaynak: 'mobil-uygulama',
				utm: null,
			});
			try {
				await secureStorage.removeItem(examDraftKey(deneme.slug));
			} catch (error) {
				console.error('Failed to clear exam draft:', error);
			}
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
	}, [answers, deneme.baslik, deneme.slug, limitSeconds, oturumId, startedAt]);

	// Auto-submit when time runs out. A single timeout instead of a 1s tick keeps the
	// whole exam screen from re-rendering every second; only <ExamClock> ticks.
	useEffect(() => {
		if (stage !== 'running' || startedAt === null) return;
		// Already over (a restored draft): submit on the next tick, never inside the effect itself.
		const msLeft = Math.max(0, startedAt + limitSeconds * 1000 - Date.now());
		const timer = setTimeout(() => void finish(), msLeft);
		return () => clearTimeout(timer);
	}, [stage, startedAt, limitSeconds, finish]);

	const start = () => {
		submittedRef.current = false;
		setOturumId(generateUuid());
		setAnswers({});
		setCurrent(0);
		setSubmitError(null);
		setStartedAt(Date.now());
		setStage('running');
		trackDeneme('deneme_baslat', deneme.baslik);
	};

	if (!draftReady) {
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
				<ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 16 }}>
					{heading}
					<View className="gap-4 p-4">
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
									onPress={start}
									className="mt-6 items-center rounded-full bg-primary px-6 py-3.5 active:bg-primary/90"
								>
									<Text className="text-sm font-bold text-primary-foreground">
										{jwt ? 'Hemen başla' : 'Kayıt gerekmez, hemen başla'}
									</Text>
								</Pressable>
								<Text className="mt-2 text-sm text-muted-foreground">
									Süre başla dediğinde başlar. Bitirince netin hemen görünür.
								</Text>
							</View>
						</Reveal>
						<SampleReport />
					</View>
				</ScrollView>
			) : stage === 'running' ? (
				<RunningStage
					deneme={deneme}
					heading={heading}
					current={current}
					answers={answers}
					answered={Object.values(answers).filter(Boolean).length}
					total={total}
					startedAt={startedAt}
					limitSeconds={limitSeconds}
					submitting={submitting}
					submitError={submitError}
					onChoose={(letter) => {
						if (submitting) return;
						setAnswers((prev) => ({
							...prev,
							[current]: prev[current] === letter ? null : letter,
						}));
					}}
					onGo={(index) => {
						if (!submitting) setCurrent(Math.min(total - 1, Math.max(0, index)));
					}}
					onFinish={() => void finish()}
				/>
			) : result ? (
				<ResultStage deneme={deneme} heading={heading} result={result} />
			) : null}
		</>
	);
}

function RunningStage({
	deneme,
	heading,
	current,
	answers,
	answered,
	total,
	startedAt,
	limitSeconds,
	submitting,
	submitError,
	onChoose,
	onGo,
	onFinish,
}: {
	deneme: DenemeDetail;
	heading: ReactElement;
	current: number;
	answers: Record<number, string | null>;
	answered: number;
	total: number;
	startedAt: number | null;
	limitSeconds: number;
	submitting: boolean;
	submitError: string | null;
	onChoose: (letter: string) => void;
	onGo: (index: number) => void;
	onFinish: () => void;
}) {
	const colors = useThemeColors();
	const question = deneme.sorular[current];

	return (
		<ScrollView
			className="flex-1"
			contentContainerStyle={{ paddingBottom: 16 }}
			stickyHeaderIndices={[1]}
			pointerEvents={submitting ? 'none' : 'auto'}
		>
			{heading}
			<View className="flex-row items-center justify-between gap-3 border-b border-border bg-card px-4 py-3">
				<View className="flex-1 flex-row items-center gap-2">
					<Text className="text-sm font-semibold text-foreground">
						Soru {current + 1}/{total}
					</Text>
					<Text className="text-sm text-muted-foreground">{answered} cevaplandı</Text>
				</View>
				{/* Keyed by the start time: a new attempt mounts a fresh clock with its own state. */}
				<ExamClock key={startedAt ?? 'idle'} startedAt={startedAt} limitSeconds={limitSeconds} />
			</View>

			{question ? (
				<View className="gap-4 p-4">
					<Reveal key={current} delay={0} distance={10}>
						<View className="rounded-3xl border border-border bg-card p-4 shadow-sm shadow-black/5">
							<Text className="text-sm font-semibold text-muted-foreground">
								{question.no}. soru
							</Text>
							<View className="mt-3">
								<RichText blocks={question.metin} />
							</View>
							{question.gorsel ? <MediaImage media={question.gorsel} className="mt-1" /> : null}

							<View
								accessibilityRole="radiogroup"
								accessibilityLabel={`${current + 1}. soru seçenekleri`}
								className="mt-3 gap-2"
							>
								{question.secenekler.map((secenek) => {
									const selected = answers[current] === secenek.harf;
									return (
										<Pressable
											key={secenek.harf}
											accessibilityRole="radio"
											accessibilityLabel={`${secenek.harf}. ${secenek.metin}`}
											accessibilityState={{ checked: selected }}
											aria-checked={selected}
											onPress={() => onChoose(secenek.harf)}
											className={cn(
												'flex-row items-start gap-3 rounded-xl border-2 p-3',
												selected
													? 'border-primary bg-primary/10'
													: 'border-input bg-card active:bg-muted',
											)}
										>
											<View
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
											</View>
											<View className="flex-1">
												<Text className="text-base leading-6 text-foreground">{secenek.metin}</Text>
												{secenek.gorsel ? (
													<MediaImage media={secenek.gorsel} className="mt-2" />
												) : null}
											</View>
										</Pressable>
									);
								})}
							</View>
							<Text className="mt-2 text-xs text-muted-foreground">
								Seçili şıkka tekrar dokunursan soru boş kalır.
							</Text>

							<View className="mt-6 flex-row items-center justify-between gap-2">
								<Pressable
									onPress={() => onGo(current - 1)}
									disabled={current === 0}
									className={cn(
										'flex-row items-center gap-1 rounded-xl border px-4 py-2.5',
										current === 0
											? 'border-border bg-muted'
											: 'border-input bg-card active:bg-muted',
									)}
								>
									<ChevronLeft
										size={16}
										color={current === 0 ? colors.mutedForeground : colors.foreground}
									/>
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
										onPress={() => onGo(current + 1)}
										className="flex-row items-center gap-1 rounded-full bg-primary px-4 py-2.5 active:bg-primary/90"
									>
										<Text className="text-sm font-semibold text-primary-foreground">Sonraki</Text>
										<ChevronRight size={16} color={colors.primaryForeground} />
									</Pressable>
								) : (
									<Pressable
										onPress={onFinish}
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
						</View>
					</Reveal>

					<View className="rounded-3xl border border-border bg-card p-4 shadow-sm shadow-black/5">
						<View className="flex-row flex-wrap gap-2">
							{deneme.sorular.map((soru, index) => {
								const isAnswered = Boolean(answers[index]);
								const isCurrent = index === current;
								return (
									<Pressable
										key={soru.no}
										onPress={() => onGo(index)}
										accessibilityLabel={`${soru.no}. soru${isAnswered ? ', cevaplandı' : ''}`}
										className={cn(
											'size-9 items-center justify-center rounded-lg border-2',
											isCurrent
												? 'border-foreground'
												: isAnswered
													? 'border-primary'
													: 'border-input',
											isAnswered ? 'bg-primary' : 'bg-card',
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
								);
							})}
						</View>
						<View className="mt-4 flex-row flex-wrap items-center justify-between gap-3">
							<Text className="text-sm text-muted-foreground">
								{total - answered > 0
									? `${total - answered} soru boş.`
									: 'Bütün sorular cevaplandı.'}
							</Text>
							<Pressable
								onPress={onFinish}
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
				</View>
			) : null}
		</ScrollView>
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
}: {
	startedAt: number | null;
	limitSeconds: number;
}) {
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

function ResultStage({
	deneme,
	heading,
	result,
}: {
	deneme: DenemeDetail;
	heading: ReactElement;
	result: SonucOzeti;
}) {
	const router = useRouter();
	const [choice, setChoice] = useState<'ask' | 'yes' | 'no'>('ask');
	const colors = useThemeColors();
	const answer = (value: 'yes' | 'no') => {
		setChoice(value);
		trackDeneme('analiz_sorusu', deneme.baslik, { cevap: value === 'yes' ? 'evet' : 'hayir' });
	};

	return (
		<ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 16 }}>
			{heading}
			<View className="gap-4 p-4">
				<Reveal delay={70}>
					<View className="rounded-3xl border border-border bg-card p-5 shadow-sm shadow-black/5">
						<Text className="font-display text-xl tracking-tight text-foreground">Sonucun</Text>
						<View className="mt-4 flex-row gap-3">
							<ResultStat label="Net" value={formatNumberTR(result.net)} highlight />
							<ResultStat label="Doğru" value={result.dogru} />
							<ResultStat label="Yanlış" value={result.yanlis} />
							<ResultStat label="Boş" value={result.bos} />
						</View>
					</View>
				</Reveal>

				<Reveal delay={120}>
					<View className="rounded-2xl border border-primary/30 bg-primary/10 p-5">
						<Text className="font-display text-lg tracking-tight text-foreground">
							Geniş analiz raporunu ister misin?
						</Text>
						<Text className="mt-1 text-sm text-muted-foreground">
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
					<ReportRequestForm
						sonucAnahtari={result.sonucAnahtari}
						denemeBaslik={deneme.baslik}
						kaynak="mobil-uygulama"
					/>
				) : null}

				<SampleReport onOpen={() => trackDeneme('ornek_rapor_tiklama', deneme.baslik)} />
			</View>
		</ScrollView>
	);
}

function MediaImage({ media, className }: { media: Media; className?: string }) {
	const resolved = resolveMedia(media);
	if (!resolved?.url) return null;
	return (
		<View className={className}>
			<Image
				source={{ uri: resolved.url }}
				accessibilityLabel={resolved.alt}
				contentFit="contain"
				style={{
					width: '100%',
					aspectRatio: (resolved.width ?? 800) / (resolved.height ?? 450),
					borderRadius: 8,
				}}
			/>
		</View>
	);
}

function Stat({ icon: Icon, value, label }: { icon: LucideIcon; value: string; label: string }) {
	const colors = useThemeColors();
	return (
		<View className="flex-1 items-center rounded-xl bg-muted p-3">
			<Icon size={16} color={colors.primary} />
			<Text className="mt-1 text-lg font-bold text-foreground">{value}</Text>
			<Text className="text-center text-xs text-muted-foreground">{label}</Text>
		</View>
	);
}

function ResultStat({
	label,
	value,
	highlight,
}: {
	label: string;
	value: string | number;
	highlight?: boolean;
}) {
	return (
		<View
			className={cn('flex-1 items-center rounded-xl p-3', highlight ? 'bg-primary' : 'bg-muted')}
		>
			<Text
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
