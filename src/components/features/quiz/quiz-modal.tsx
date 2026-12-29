import {
	AlertCircle,
	ArrowLeft,
	ArrowRight,
	CheckCircle,
	Clock,
	RotateCcw,
	Target,
	Trophy,
	X,
	XCircle,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import Animated, {
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withSequence,
	withSpring,
	withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Kazanc } from '@/components/features/puan/kazanc';
import { AnimatedProgress, Celebration, CountUp, Pop, Reveal } from '@/components/shared/motion';
import { RichText } from '@/components/shared/rich-text';
import { VideoSolutionLink } from '@/components/shared/video-solution-link';
import {
	type ApiAnswerOption,
	type ApiQuestion,
	type ApiQuiz,
	type QuizResult,
	submitQuiz,
} from '@/lib/api';
import { useThemeColors } from '@/lib/theme';
import { cn, formatClock, generateUuid } from '@/lib/utils';

interface QuizModalProps {
	visible: boolean;
	quiz: ApiQuiz;
	jwt: string;
	onClose: () => void;
}

/** One sitting of a quiz: its answers, clock and submission. Opening the modal starts a new one. */
function useQuizAttempt({ visible, quiz, jwt }: Readonly<Omit<QuizModalProps, 'onClose'>>) {
	const [currentIndex, setCurrentIndex] = useState(0);
	const [answers, setAnswers] = useState<Record<number, number>>({});
	const [result, setResult] = useState<QuizResult | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
	// One id per attempt, reused when retrying a failed submission so the backend can dedupe.
	const submissionIdRef = useRef<string | null>(null);
	const expirySubmitAttemptedRef = useRef(false);

	const reset = useCallback(() => {
		setCurrentIndex(0);
		setAnswers({});
		setResult(null);
		setIsSubmitting(false);
		setSubmitError(null);
		setRemainingSeconds(quiz.timeLimit ? quiz.timeLimit * 60 : null);
		submissionIdRef.current = null;
		expirySubmitAttemptedRef.current = false;
	}, [quiz.timeLimit]);

	// Opening the modal starts a fresh attempt. The state is reset while rendering (React's
	// pattern for state that follows a prop); the refs are reset in an effect, since refs must
	// not be written during render.
	const [wasVisible, setWasVisible] = useState(false);
	if (visible !== wasVisible) {
		setWasVisible(visible);
		if (visible) {
			setCurrentIndex(0);
			setAnswers({});
			setResult(null);
			setIsSubmitting(false);
			setSubmitError(null);
			setRemainingSeconds(quiz.timeLimit ? quiz.timeLimit * 60 : null);
		}
	}
	useEffect(() => {
		if (!visible) return;
		submissionIdRef.current = null;
		expirySubmitAttemptedRef.current = false;
	}, [visible]);

	const questions = quiz.questions;
	const allAnswered = questions.every((q) => answers[q.id] !== undefined);
	const timeSeconds = quiz.timeLimit ? quiz.timeLimit * 60 : null;

	// Counts down against a fixed deadline, so time in the background is not given back. A retake
	// flips `clockRunning` back on, which starts a fresh countdown.
	const clockRunning = visible && !result && remainingSeconds !== null && remainingSeconds > 0;
	useEffect(() => {
		if (!clockRunning || timeSeconds === null) return;
		const deadline = Date.now() + timeSeconds * 1000;
		const timer = setInterval(() => {
			setRemainingSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
		}, 1000);
		return () => clearInterval(timer);
	}, [clockRunning, timeSeconds]);

	const handleSubmit = useCallback(async () => {
		if (isSubmitting || result || !allAnswered) return;
		setIsSubmitting(true);
		setSubmitError(null);
		submissionIdRef.current ??= generateUuid();
		try {
			const quizResult = await submitQuiz(quiz.documentId, answers, submissionIdRef.current, jwt);
			setResult(quizResult);
		} catch {
			setSubmitError('Quiz kaydedilemedi. Lütfen tekrar deneyin.');
		} finally {
			setIsSubmitting(false);
		}
	}, [allAnswered, answers, isSubmitting, jwt, quiz.documentId, result]);

	// When the time runs out, a finished quiz is sent; an unfinished one offers a retake.
	useEffect(() => {
		if (
			visible &&
			allAnswered &&
			remainingSeconds === 0 &&
			!result &&
			!isSubmitting &&
			!expirySubmitAttemptedRef.current
		) {
			expirySubmitAttemptedRef.current = true;
			void handleSubmit();
		}
	}, [visible, allAnswered, remainingSeconds, result, isSubmitting, handleSubmit]);

	return {
		currentIndex,
		answers,
		result,
		isSubmitting,
		submitError,
		remainingSeconds,
		timeSeconds,
		allAnswered,
		choose: (questionId: number, optionId: number) =>
			setAnswers((prev) => ({ ...prev, [questionId]: optionId })),
		go: (step: number) => setCurrentIndex((index) => index + step),
		submit: handleSubmit,
		reset,
	};
}

type QuizAttempt = Readonly<ReturnType<typeof useQuizAttempt>>;

export default function QuizModal({ visible, quiz, jwt, onClose }: Readonly<QuizModalProps>) {
	const colors = useThemeColors();
	const reduceMotion = useReducedMotion();
	// The modal draws behind the status and navigation bars.
	const insets = useSafeAreaInsets();
	const attempt = useQuizAttempt({ visible, quiz, jwt });
	const { currentIndex, result, isSubmitting } = attempt;
	const question = quiz.questions[currentIndex];

	return (
		<Modal
			visible={visible}
			animationType={reduceMotion ? 'none' : 'slide'}
			onRequestClose={onClose}
		>
			<View className="flex-1 bg-background" style={{ paddingBottom: insets.bottom }}>
				<View
					className="gap-3 border-b border-border bg-card px-5 pb-4"
					style={{ paddingTop: insets.top + 12 }}
				>
					<View className="flex-row items-start gap-3">
						<View className="flex-1 gap-1">
							<View className="flex-row items-center gap-2">
								<Target size={20} color={colors.primary} />
								<Text className="flex-1 text-lg font-bold text-foreground">{quiz.title}</Text>
							</View>
							{quiz.description ? (
								<Text className="text-sm text-muted-foreground">{quiz.description}</Text>
							) : null}
						</View>
						<Pressable
							onPress={onClose}
							disabled={isSubmitting}
							accessibilityRole="button"
							accessibilityLabel="Quizi kapat"
							className="rounded-full bg-muted p-2 active:bg-secondary"
						>
							<X size={18} color={colors.mutedForeground} />
						</Pressable>
					</View>
					{result ? null : (
						<QuizStatus
							index={currentIndex}
							total={quiz.questions.length}
							seconds={
								attempt.timeSeconds === null
									? null
									: (attempt.remainingSeconds ?? attempt.timeSeconds)
							}
						/>
					)}
				</View>

				{result ? (
					<ResultScreen
						questions={quiz.questions}
						passingScore={quiz.passingScore || 70}
						result={result}
						onRetake={attempt.reset}
						onClose={onClose}
					/>
				) : null}
				{!result && question ? (
					<QuestionScreen question={question} total={quiz.questions.length} attempt={attempt} />
				) : null}
			</View>
		</Modal>
	);
}

/** The clock (for a timed quiz), "3 / 10" and the progress bar. */
function QuizStatus({
	index,
	total,
	seconds,
}: Readonly<{ index: number; total: number; seconds: number | null }>) {
	const colors = useThemeColors();
	const timeExpiring = seconds !== null && seconds <= 10;
	return (
		<>
			<View className="flex-row items-center justify-between">
				{seconds === null ? (
					<View />
				) : (
					<View className="flex-row items-center gap-1.5">
						<Clock size={14} color={timeExpiring ? colors.destructive : colors.mutedForeground} />
						<Text
							className={cn('text-sm', timeExpiring ? 'text-destructive' : 'text-muted-foreground')}
						>
							{formatClock(seconds)}
						</Text>
					</View>
				)}
				<View className="rounded-full border border-input px-2.5 py-1">
					<Text className="text-xs font-semibold text-muted-foreground">
						{index + 1} / {total}
					</Text>
				</View>
			</View>
			<AnimatedProgress
				progress={total ? ((index + 1) / total) * 100 : 0}
				className="h-2"
				accessibilityLabel="Quiz ilerlemesi"
			/>
		</>
	);
}

function QuestionScreen({
	question,
	total,
	attempt,
}: Readonly<{ question: ApiQuestion; total: number; attempt: QuizAttempt }>) {
	const colors = useThemeColors();
	const { answers, choose, currentIndex, isSubmitting, remainingSeconds } = attempt;
	const options = useMemo(
		() => [...(question.options ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
		[question],
	);
	return (
		<ScrollView
			className="flex-1"
			contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 16 }}
			pointerEvents={isSubmitting ? 'none' : 'auto'}
		>
			<Reveal key={question.id}>
				<View className="gap-4">
					<View className="flex-row gap-3">
						<View className="h-7 w-7 items-center justify-center rounded-lg bg-primary">
							<Text className="text-sm font-bold text-primary-foreground">{currentIndex + 1}</Text>
						</View>
						<View className="flex-1">
							<RichText blocks={question.text} />
						</View>
					</View>

					<View className="gap-3">
						{options.map((option, index) => (
							<Reveal key={option.id} delay={index * 45} distance={8}>
								<OptionRow
									option={option}
									selected={answers[question.id] === option.id}
									disabled={isSubmitting || remainingSeconds === 0}
									onSelect={() => choose(question.id, option.id)}
								/>
							</Reveal>
						))}
					</View>
				</View>
			</Reveal>

			<View className="flex-row items-center gap-2">
				<Text className="text-sm text-muted-foreground">Puan: 1</Text>
				{answers[question.id] !== undefined ? (
					<View className="flex-row items-center gap-1 rounded-full bg-success/10 px-2.5 py-1">
						<CheckCircle size={12} color={colors.success} />
						<Text className="text-xs font-semibold text-success">Cevaplanmış</Text>
					</View>
				) : null}
			</View>

			<SubmitError attempt={attempt} />

			<QuestionNav total={total} attempt={attempt} />
		</ScrollView>
	);
}

function SubmitError({ attempt }: Readonly<{ attempt: QuizAttempt }>) {
	const { isSubmitting, submit, submitError } = attempt;
	if (!submitError) return null;
	return (
		<View className="gap-2">
			<Text className="text-sm text-destructive">{submitError}</Text>
			<Pressable
				onPress={() => void submit()}
				disabled={isSubmitting}
				className="self-start rounded-full border border-input bg-card px-4 py-2 active:bg-muted"
			>
				<Text className="text-sm font-semibold text-foreground">Gönderimi tekrar dene</Text>
			</Pressable>
		</View>
	);
}

/** Previous and next; the last question has the submit button instead of next. */
function QuestionNav({ total, attempt }: Readonly<{ total: number; attempt: QuizAttempt }>) {
	const colors = useThemeColors();
	const { allAnswered, currentIndex, go, isSubmitting, remainingSeconds, reset, submit } = attempt;
	const locked = isSubmitting || remainingSeconds === 0;
	const submittable = allAnswered && !isSubmitting;
	return (
		<View className="items-center gap-3">
			{!allAnswered && remainingSeconds === 0 ? (
				<View
					accessibilityRole="alert"
					className="items-start gap-3 self-stretch rounded-xl bg-destructive/10 p-4"
				>
					<Text className="text-sm leading-5 text-destructive">
						Süre doldu. Tüm sorular cevaplanmadığı için quiz gönderilemedi.
					</Text>
					<Pressable
						onPress={reset}
						accessibilityRole="button"
						className="flex-row items-center gap-2 rounded-full bg-primary px-5 py-3 active:bg-primary/90"
					>
						<RotateCcw size={16} color={colors.primaryForeground} />
						<Text className="text-sm font-semibold text-primary-foreground">Tekrar Dene</Text>
					</Pressable>
				</View>
			) : null}
			{!allAnswered && remainingSeconds !== 0 ? (
				<View className="flex-row items-center gap-1.5">
					<AlertCircle size={14} color={colors.warning} />
					<Text className="text-sm text-warning">Göndermek için tüm soruları cevaplayın</Text>
				</View>
			) : null}
			<View className="flex-row items-center justify-between gap-3 self-stretch">
				<Pressable
					disabled={currentIndex === 0 || locked}
					onPress={() => go(-1)}
					accessibilityRole="button"
					accessibilityLabel="Önceki soru"
					className={cn(
						'flex-row items-center gap-2 rounded-xl border border-input bg-card px-5 py-3 active:bg-muted',
						currentIndex === 0 && 'opacity-40',
					)}
				>
					<ArrowLeft size={16} color={colors.mutedForeground} />
					<Text className="text-sm font-semibold text-foreground">Önceki</Text>
				</Pressable>
				{currentIndex === total - 1 ? (
					<Pressable
						disabled={!submittable}
						onPress={() => void submit()}
						accessibilityRole="button"
						className={cn(
							'flex-row items-center gap-2 rounded-full bg-primary px-5 py-3 active:bg-primary/90',
							!submittable && 'opacity-40',
						)}
					>
						<Trophy size={16} color={colors.primaryForeground} />
						<Text className="text-sm font-semibold text-primary-foreground">
							{isSubmitting ? 'Gönderiliyor...' : 'Quizi Gönder'}
						</Text>
					</Pressable>
				) : (
					<Pressable
						onPress={() => go(1)}
						disabled={locked}
						accessibilityRole="button"
						accessibilityLabel="Sonraki soru"
						className="flex-row items-center gap-2 rounded-full bg-primary px-5 py-3 active:bg-primary/90 disabled:opacity-40"
					>
						<Text className="text-sm font-semibold text-primary-foreground">Sonraki</Text>
						<ArrowRight size={16} color={colors.primaryForeground} />
					</Pressable>
				)}
			</View>
		</View>
	);
}

function OptionRow({
	option,
	selected,
	disabled,
	onSelect,
}: Readonly<{
	option: ApiAnswerOption;
	selected: boolean;
	disabled: boolean;
	onSelect: () => void;
}>) {
	const reduceMotion = useReducedMotion();
	const scale = useSharedValue(1);

	useEffect(() => {
		if (!selected || disabled || reduceMotion) {
			scale.value = 1;
			return;
		}
		scale.value = withSequence(
			withTiming(0.97, { duration: 90 }),
			withSpring(1, { damping: 14, stiffness: 240 }),
		);
	}, [disabled, reduceMotion, scale, selected]);

	const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

	return (
		<Animated.View style={animatedStyle}>
			<Pressable
				onPress={onSelect}
				disabled={disabled}
				accessibilityRole="radio"
				accessibilityState={{ checked: selected, disabled }}
				className={cn(
					'flex-row items-center gap-3 rounded-xl border p-4',
					selected ? 'border-primary bg-primary/10' : 'border-input bg-card active:bg-muted',
					disabled && 'opacity-60',
				)}
			>
				<View
					className={cn(
						'size-5 items-center justify-center rounded-full border-2',
						selected ? 'border-primary' : 'border-input',
					)}
				>
					{selected ? (
						<Pop>
							<View className="size-2.5 rounded-full bg-primary" />
						</Pop>
					) : null}
				</View>
				<Text
					className={cn(
						'flex-1 text-base',
						selected ? 'font-semibold text-foreground' : 'text-foreground',
					)}
				>
					{option.text}
				</Text>
			</Pressable>
		</Animated.View>
	);
}

function ResultScreen({
	questions,
	passingScore,
	result,
	onRetake,
	onClose,
}: Readonly<{
	questions: ApiQuestion[];
	/** Percent. */
	passingScore: number;
	result: QuizResult;
	onRetake: () => void;
	onClose: () => void;
}>) {
	const colors = useThemeColors();

	return (
		<ScrollView
			className="flex-1"
			contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 20 }}
		>
			<Reveal>
				<View className="items-center gap-2">
					{result.passed ? <Celebration /> : null}
					<View
						className={cn(
							'rounded-full p-3',
							result.passed ? 'bg-success/10' : 'bg-destructive/10',
						)}
					>
						<Pop delay={250}>
							{result.passed ? (
								<Trophy size={32} color={colors.success} />
							) : (
								<XCircle size={32} color={colors.destructive} />
							)}
						</Pop>
					</View>
					<Text className="text-center font-display text-xl tracking-tight text-foreground">
						{result.passed ? 'Tebrikler!' : 'Tekrar Deneyin!'}
					</Text>
					<Text className="text-center text-muted-foreground">
						{result.passed
							? 'Quizi başarıyla tamamladınız!'
							: `Geçmek için %${passingScore} gerekli. Puanınız %${result.percentage.toFixed(1)}`}
					</Text>
				</View>
			</Reveal>

			<Kazanc puan={result.puan} onLeave={onClose} />

			<View className="flex-row flex-wrap gap-3">
				<StatTile
					value={`${result.percentage.toFixed(1)}%`}
					label="Başarı"
					tone="primary"
					delay={70}
				/>
				<StatTile value={result.correctAnswers} label="Doğru" tone="success" delay={120} />
				<StatTile
					value={result.totalQuestions - result.correctAnswers}
					label="Yanlış"
					tone="destructive"
					delay={170}
				/>
				<StatTile
					value={`${result.earnedPoints}/${result.totalPoints}`}
					label="Doğru / soru"
					tone="primary"
					delay={220}
				/>
			</View>

			{result.videoCozum ? (
				<View className="gap-3 rounded-xl border border-border bg-card p-4">
					<Text className="text-sm text-muted-foreground">
						Soruların çözümünü videodan adım adım izle.
					</Text>
					<VideoSolutionLink url={result.videoCozum} label="Videolu çözümü izle" primary />
				</View>
			) : null}

			<Reveal delay={220}>
				<View className="gap-3">
					<Text className="text-lg font-bold text-foreground">Soru İncelemesi</Text>
					{result.attempts.map((attempt, index) => (
						<Reveal key={attempt.questionId} delay={Math.min(index * 45, 270)} distance={10}>
							<AttemptRow attempt={attempt} questions={questions} />
						</Reveal>
					))}
				</View>
			</Reveal>

			<Reveal delay={300}>
				<View className="flex-row justify-center gap-3">
					<Pressable
						onPress={onRetake}
						accessibilityRole="button"
						className="flex-row items-center gap-2 rounded-full bg-primary px-5 py-3 active:bg-primary/90"
					>
						<RotateCcw size={16} color={colors.primaryForeground} />
						<Text className="text-sm font-semibold text-primary-foreground">Tekrar Dene</Text>
					</Pressable>
					<Pressable
						onPress={onClose}
						accessibilityRole="button"
						className="rounded-xl border border-input bg-card px-5 py-3 active:bg-muted"
					>
						<Text className="text-sm font-semibold text-foreground">Quizi Kapat</Text>
					</Pressable>
				</View>
			</Reveal>
		</ScrollView>
	);
}

const TILE_TONES = {
	primary: { background: 'bg-primary/10', text: 'text-primary' },
	success: { background: 'bg-success/10', text: 'text-success' },
	destructive: { background: 'bg-destructive/10', text: 'text-destructive' },
};

function StatTile({
	value,
	label,
	tone,
	delay,
}: Readonly<{
	/** A number counts up from zero. */
	value: string | number;
	label: string;
	tone: keyof typeof TILE_TONES;
	delay: number;
}>) {
	const valueClass = cn('font-display text-xl tracking-tight', TILE_TONES[tone].text);
	return (
		<View style={{ flexGrow: 1, flexBasis: '44%' }}>
			<Reveal delay={delay} distance={10}>
				<View
					accessible
					accessibilityLabel={`${label}: ${value}`}
					className={cn('items-center rounded-xl p-4', TILE_TONES[tone].background)}
				>
					{typeof value === 'number' ? (
						<CountUp value={value} className={valueClass} />
					) : (
						<Text className={valueClass}>{value}</Text>
					)}
					<Text className="text-sm text-muted-foreground">{label}</Text>
				</View>
			</Reveal>
		</View>
	);
}

function AttemptRow({
	attempt,
	questions,
}: Readonly<{
	attempt: QuizResult['attempts'][number];
	questions: ApiQuestion[];
}>) {
	const colors = useThemeColors();
	const index = questions.findIndex((q) => q.id === attempt.questionId);
	const question = index >= 0 ? questions[index] : undefined;
	return (
		<View
			className={cn(
				'rounded-xl border border-l-4 border-border bg-card p-4',
				attempt.isCorrect ? 'border-l-success' : 'border-l-destructive',
			)}
		>
			<View className="flex-row gap-3">
				<View className="mt-0.5">
					{attempt.isCorrect ? (
						<CheckCircle size={20} color={colors.success} />
					) : (
						<XCircle size={20} color={colors.destructive} />
					)}
				</View>
				<View className="flex-1 gap-1">
					{question ? (
						<View>
							<Text className="font-medium text-foreground">{index + 1}. soru</Text>
							<RichText blocks={question.text} />
						</View>
					) : null}
					<Text className="text-sm text-muted-foreground">
						Cevabınız:{' '}
						<Text
							className={cn(
								'font-semibold',
								attempt.isCorrect ? 'text-success' : 'text-destructive',
							)}
						>
							{attempt.selectedAnswer}
						</Text>
					</Text>
					{!attempt.isCorrect ? (
						<Text className="text-sm text-muted-foreground">
							Doğru cevap:{' '}
							<Text className="font-semibold text-primary">{attempt.correctAnswer}</Text>
						</Text>
					) : null}
					{attempt.explanation?.length ? (
						<View className="mt-2 rounded-lg bg-muted p-3">
							<Text className="text-sm font-bold text-primary">Açıklama:</Text>
							<RichText blocks={attempt.explanation} />
						</View>
					) : null}
					{attempt.videoCozum ? (
						<View className="mt-2">
							<VideoSolutionLink url={attempt.videoCozum} label="Çözümü izle" />
						</View>
					) : null}
				</View>
			</View>
		</View>
	);
}
