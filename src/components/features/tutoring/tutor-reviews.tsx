import { Link } from 'expo-router';
import { Star } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { RatingStars } from '@/components/shared/rating-stars';
import { useAsync } from '@/hooks/use-async';
import {
	type ApiTutoringProfile,
	deleteTutorReview,
	EMPTY_RATING,
	getMyTutorReview,
	getTutorReviews,
	LessonCodeError,
	saveTutorReview,
} from '@/lib/api';
import { withAppReturn } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import { cn, formatDateTR, formatNumberTR } from '@/lib/utils';
import { useIsAuthenticated, useJWT } from '@/stores/auth-store';

const RATING_LABELS = ['', 'Çok kötü', 'Kötü', 'Orta', 'İyi', 'Mükemmel'];
const GENERIC_ERROR = 'Bir sorun oluştu, lütfen tekrar deneyin.';

function StarInput({ value, onChange }: { value: number; onChange: (value: number) => void }) {
	const colors = useThemeColors();

	return (
		<View className="flex-row items-center gap-3">
			<View
				accessibilityRole="radiogroup"
				accessibilityLabel="Değerlendirme puanı"
				className="flex-row gap-1"
			>
				{[1, 2, 3, 4, 5].map((n) => (
					<Pressable
						key={n}
						accessibilityRole="radio"
						accessibilityLabel={`${n} yıldız, ${RATING_LABELS[n]}`}
						accessibilityState={{ checked: n === value }}
						aria-checked={n === value}
						onPress={() => onChange(n)}
						hitSlop={4}
					>
						<Star
							size={32}
							color={n <= value ? colors.warning : colors.input}
							fill={n <= value ? colors.warning : 'transparent'}
						/>
					</Pressable>
				))}
			</View>
			<Text className="text-sm text-muted-foreground">{RATING_LABELS[value]}</Text>
		</View>
	);
}

export function TutorReviews({
	tutor,
	returnPath,
}: {
	tutor: ApiTutoringProfile;
	returnPath?: string;
}) {
	const jwt = useJWT();
	const isAuthenticated = useIsAuthenticated();
	const colors = useThemeColors();
	const [rating, setRating] = useState(0);
	const [comment, setComment] = useState('');
	const [hasReview, setHasReview] = useState(false);
	const [code, setCode] = useState('');
	const [needsCode, setNeedsCode] = useState(false);
	const [errorText, setErrorText] = useState(GENERIC_ERROR);
	const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

	const publicReviews = useAsync(() => getTutorReviews(tutor.documentId), [tutor.documentId]);

	const myReview = useAsync(
		async () => (jwt ? getMyTutorReview(tutor.documentId, jwt) : null),
		[tutor.documentId, jwt],
	);

	// Fill the form from the student's saved review each time a new answer arrives. Adjusted
	// while rendering (React's pattern for state that follows other data), not in an effect.
	const loadedReview = myReview.loading || myReview.error ? undefined : myReview.data;
	const [formFilledFrom, setFormFilledFrom] = useState<typeof loadedReview>(undefined);
	if (loadedReview !== undefined && loadedReview !== formFilledFrom) {
		setFormFilledFrom(loadedReview);
		setHasReview(Boolean(loadedReview?.review));
		setRating(loadedReview?.review?.rating ?? 0);
		setComment(loadedReview?.review?.comment ?? '');
		setNeedsCode(loadedReview?.hasLessonRecord === false);
	}

	const summary = publicReviews.data?.meta ?? EMPTY_RATING;
	const reviews = publicReviews.data?.data ?? [];

	const refreshAfterMutation = () => {
		publicReviews.reload();
		myReview.reload();
	};

	const canSubmit =
		Boolean(jwt && rating && (!needsCode || code.trim())) &&
		status !== 'saving' &&
		!myReview.loading &&
		!myReview.error;

	const submit = async () => {
		if (!canSubmit || !jwt) return;
		setStatus('saving');
		try {
			await saveTutorReview(tutor.documentId, { rating, comment, ...(needsCode && { code }) }, jwt);
			setHasReview(true);
			setNeedsCode(false);
			setStatus('saved');
			refreshAfterMutation();
		} catch (error) {
			const refused = error instanceof LessonCodeError;
			setErrorText(refused ? error.message : GENERIC_ERROR);
			if (refused) setNeedsCode(true);
			setStatus('error');
		}
	};

	const remove = async () => {
		if (!jwt || status === 'saving') return;
		setStatus('saving');
		try {
			await deleteTutorReview(tutor.documentId, jwt);
			setHasReview(false);
			setRating(0);
			setComment('');
			setStatus('idle');
			refreshAfterMutation();
		} catch {
			setErrorText(GENERIC_ERROR);
			setStatus('error');
		}
	};

	return (
		<View className="rounded-3xl border border-border bg-card p-5">
			<View className="mb-5 flex-row flex-wrap items-end justify-between gap-3">
				<View>
					<Text className="font-display text-lg tracking-tight text-foreground">
						Öğrenci Değerlendirmeleri
					</Text>
					{summary.count > 0 ? (
						<View className="mt-2 flex-row flex-wrap items-center gap-2">
							<Text className="font-display text-xl tracking-tight text-foreground">
								{formatNumberTR(summary.average)}
							</Text>
							<RatingStars rating={summary.average} size={20} />
							<Text className="text-sm text-muted-foreground">({summary.count} değerlendirme)</Text>
						</View>
					) : (
						<Text className="mt-1 text-sm text-muted-foreground">Henüz değerlendirme yok.</Text>
					)}
				</View>
				{summary.satisfaction !== null ? (
					<View className="items-center rounded-full bg-primary/10 px-4 py-2">
						<Text className="font-display text-lg tracking-tight text-primary">
							%{summary.satisfaction}
						</Text>
						<Text className="text-xs text-muted-foreground">Memnuniyet</Text>
					</View>
				) : null}
			</View>

			{isAuthenticated && jwt ? (
				myReview.loading ? (
					<ActivityIndicator size="small" color={colors.primary} />
				) : myReview.error ? (
					<View className="mb-6 gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4">
						<Text className="text-sm text-destructive">
							Değerlendirmeniz yüklenemedi. Mevcut değerlendirmenizi silmemek için formu kapattık.
						</Text>
						<Pressable onPress={myReview.reload} className="self-start active:opacity-70">
							<Text className="text-sm font-semibold text-destructive">Tekrar dene</Text>
						</Pressable>
					</View>
				) : (
					<View className="mb-6 rounded-xl border border-border bg-muted p-4">
						<Text className="mb-3 text-sm font-semibold text-foreground">
							{hasReview
								? 'Değerlendirmenizi güncelleyin'
								: `${tutor.name} hakkında ne düşünüyorsunuz?`}
						</Text>
						<StarInput
							value={rating}
							onChange={(value) => {
								setRating(value);
								setStatus('idle');
							}}
						/>
						<TextInput
							accessibilityLabel="Değerlendirme yorumu"
							value={comment}
							onChangeText={(text) => {
								setComment(text);
								setStatus('idle');
							}}
							maxLength={1000}
							multiline
							placeholder="Deneyiminizi diğer öğrenci ve velilerle paylaşın (isteğe bağlı)"
							placeholderTextColor={colors.mutedForeground}
							className="mt-3 rounded-lg border border-input bg-card p-3 text-sm text-foreground"
							style={{ minHeight: 80, textAlignVertical: 'top' }}
						/>
						{needsCode ? (
							<View className="mt-3">
								<TextInput
									accessibilityLabel="Değerlendirme kodu"
									value={code}
									onChangeText={(text) => {
										setCode(text);
										setStatus('idle');
									}}
									maxLength={20}
									autoCapitalize="characters"
									autoCorrect={false}
									placeholder="Değerlendirme kodu (XXXX-XXXX-XXXX)"
									placeholderTextColor={colors.mutedForeground}
									className="rounded-lg border border-input bg-card p-3 text-sm text-foreground"
								/>
								<Text className="mt-2 text-sm text-muted-foreground">
									Ücretli dersinizden sonra size verilen tek kullanımlık kod.
									{hasReview ? ' Kodu girene kadar değerlendirmeniz görünmez.' : ''}
								</Text>
							</View>
						) : null}
						<View className="mt-3 flex-row flex-wrap items-center gap-3">
							<Pressable
								onPress={submit}
								disabled={!canSubmit}
								className={cn(
									'rounded-full bg-primary px-6 py-3 active:opacity-80',
									!canSubmit && 'opacity-50',
								)}
							>
								<Text className="text-sm font-bold text-primary-foreground">
									{status === 'saving' ? 'Kaydediliyor...' : hasReview ? 'Güncelle' : 'Gönder'}
								</Text>
							</Pressable>
							{hasReview ? (
								<Pressable
									onPress={remove}
									disabled={status === 'saving'}
									className="rounded-xl px-4 py-3 active:bg-muted"
								>
									<Text className="text-sm font-medium text-muted-foreground">
										Değerlendirmemi sil
									</Text>
								</Pressable>
							) : null}
						</View>
						{status === 'saved' ? (
							<Text className="mt-3 text-sm text-success">
								Teşekkürler, değerlendirmeniz kaydedildi.
							</Text>
						) : null}
						{status === 'error' ? (
							<Text className="mt-3 text-sm text-destructive">{errorText}</Text>
						) : null}
					</View>
				)
			) : (
				<View className="mb-6 rounded-xl border border-border bg-muted p-4">
					<Text className="text-sm text-muted-foreground">
						Değerlendirme yapmak için{' '}
						<Link href={withAppReturn('/giris', returnPath)}>
							<Text className="font-medium text-primary underline">giriş yapın</Text>
						</Link>{' '}
						veya{' '}
						<Link href={withAppReturn('/kayit-ol', returnPath)}>
							<Text className="font-medium text-primary underline">üye olun</Text>
						</Link>
						.
					</Text>
				</View>
			)}

			{publicReviews.loading && !publicReviews.data ? (
				<ActivityIndicator size="small" color={colors.primary} />
			) : null}

			{publicReviews.error ? (
				<View className="gap-2 border-t border-border py-4">
					<Text className="text-sm text-destructive">Değerlendirmeler yüklenemedi.</Text>
					<Pressable onPress={publicReviews.reload} className="self-start active:opacity-70">
						<Text className="text-sm font-semibold text-primary">Tekrar dene</Text>
					</Pressable>
				</View>
			) : null}

			{reviews.map((review, index) => (
				<View
					key={`${review.author}-${review.updatedAt}-${index}`}
					className="border-t border-border py-4"
				>
					<View className="mb-1 flex-row flex-wrap items-center gap-2">
						<RatingStars rating={review.rating} />
						<Text className="text-sm font-medium text-foreground">{review.author}</Text>
						<Text className="text-xs text-muted-foreground">{formatDateTR(review.updatedAt)}</Text>
					</View>
					{review.comment ? (
						<Text className="text-sm text-muted-foreground">{review.comment}</Text>
					) : null}
				</View>
			))}
		</View>
	);
}
