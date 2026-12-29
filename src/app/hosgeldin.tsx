import { Stack, useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { EmptyState } from '@/components/shared/states';
import type { Hedef } from '@/lib/auth';
import { selectionFeedback } from '@/lib/haptics';
import { GRADES, HEDEFLER, suggestedHedef } from '@/lib/onboarding';
import { withAppReturn } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { useAuthStore, useUser } from '@/stores/auth-store';

const STEPS = [1, 2];

function StepTitle({ title, text }: Readonly<{ title: string; text: string }>) {
	return (
		<View className="mb-5 gap-1">
			<Text accessibilityRole="header" className="font-display text-xl text-foreground">
				{title}
			</Text>
			<Text className="text-sm text-muted-foreground">{text}</Text>
		</View>
	);
}

function GradeStep({
	value,
	onChange,
}: Readonly<{
	value: number | null;
	onChange: (grade: number) => void;
}>) {
	return (
		<View>
			<StepTitle title="Kaçıncı sınıftasın?" text="Sana bu sınıfın derslerini göstereceğiz." />
			<View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-3">
				{GRADES.map((grade) => {
					const selected = value === grade;
					return (
						<Pressable
							key={grade}
							testID={`grade-${grade}`}
							onPress={() => {
								if (!selected) selectionFeedback();
								onChange(grade);
							}}
							accessibilityRole="radio"
							accessibilityLabel={`${grade}. sınıf`}
							accessibilityState={{ checked: selected }}
							aria-checked={selected}
							className={cn(
								'h-16 min-w-[21%] flex-1 items-center justify-center rounded-xl border',
								selected ? 'border-primary bg-primary' : 'border-border bg-card active:bg-muted',
							)}
						>
							<Text
								className={cn(
									'font-display text-xl',
									selected ? 'text-primary-foreground' : 'text-foreground',
								)}
							>
								{grade}
							</Text>
							<Text
								className={cn(
									'text-xs',
									selected ? 'text-primary-foreground' : 'text-muted-foreground',
								)}
							>
								sınıf
							</Text>
						</Pressable>
					);
				})}
			</View>
		</View>
	);
}

function GoalStep({
	value,
	onChange,
}: Readonly<{ value: Hedef | null; onChange: (goal: Hedef) => void }>) {
	const colors = useThemeColors();
	return (
		<View>
			<StepTitle title="Neye hazırlanıyorsun?" text="Sonra profilinden değiştirebilirsin." />
			<View accessibilityRole="radiogroup" className="gap-3">
				{HEDEFLER.map((goal) => {
					const selected = value === goal.value;
					return (
						<Pressable
							key={goal.value}
							onPress={() => {
								if (!selected) selectionFeedback();
								onChange(goal.value);
							}}
							accessibilityRole="radio"
							accessibilityLabel={`${goal.title}: ${goal.description}`}
							accessibilityState={{ checked: selected }}
							aria-checked={selected}
							className={cn(
								'min-h-16 flex-row items-center gap-3 rounded-xl border px-4 py-3.5',
								selected ? 'border-primary bg-primary' : 'border-border bg-card active:bg-muted',
							)}
						>
							<View className="flex-1">
								<Text
									className={cn(
										'font-semibold',
										selected ? 'text-primary-foreground' : 'text-foreground',
									)}
								>
									{goal.title}
								</Text>
								<Text
									className={cn(
										'text-sm',
										selected ? 'text-primary-foreground' : 'text-muted-foreground',
									)}
								>
									{goal.description}
								</Text>
							</View>
							{selected ? <Check size={18} color={colors.primaryForeground} /> : null}
						</Pressable>
					);
				})}
			</View>
		</View>
	);
}

/** Two short questions after signing in: the grade and what the student is preparing for. */
function WelcomeSteps() {
	const router = useRouter();
	const colors = useThemeColors();
	const user = useUser();
	const saveProfile = useAuthStore((state) => state.saveProfile);
	const [step, setStep] = useState(1);
	const [sinif, setSinif] = useState<number | null>(user?.sinif ?? null);
	const [hedef, setHedef] = useState<Hedef | null>(user?.hedef ?? null);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const chooseGrade = (grade: number) => {
		setSinif(grade);
		setHedef(suggestedHedef(grade));
	};

	const save = async () => {
		if (!sinif || !hedef || busy) return;
		setBusy(true);
		setError(null);
		try {
			await saveProfile({ sinif, hedef });
			router.replace({ pathname: '/courses', params: { sinif: String(sinif) } });
		} catch (cause) {
			console.error('Failed to save the profile:', cause);
			setError('Kaydedilemedi. Lütfen tekrar deneyin.');
			setBusy(false);
		}
	};

	const next =
		step === 1 ? { label: 'İleri', ready: !!sinif } : { label: 'Derslerime git', ready: !!hedef };

	return (
		<ScrollView className="flex-1" contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
			<Text className="font-display-bold text-[26px] leading-[31px] tracking-tight text-foreground">
				Hoş geldin, {user?.name}!
			</Text>
			<Text className="mt-2 text-base text-muted-foreground">
				İki kısa soru, sonra sana uygun derslere geçelim.
			</Text>

			<View className="my-6 gap-2">
				<Text accessibilityLiveRegion="polite" className="text-sm font-semibold text-primary">
					Adım {step} / {STEPS.length}
				</Text>
				<View className="flex-row gap-2">
					{STEPS.map((number) => (
						<View
							key={number}
							className={cn(
								'h-1.5 flex-1 rounded-full',
								number <= step ? 'bg-primary' : 'bg-secondary',
							)}
						/>
					))}
				</View>
			</View>

			{step === 1 ? (
				<GradeStep value={sinif} onChange={chooseGrade} />
			) : (
				<GoalStep value={hedef} onChange={setHedef} />
			)}

			{error ? (
				<Text accessibilityRole="alert" className="mt-5 text-sm text-destructive">
					{error}
				</Text>
			) : null}

			<View className="mt-8 flex-row items-center justify-between gap-3">
				{step === 1 ? (
					<Pressable
						onPress={() => router.replace('/')}
						accessibilityRole="button"
						hitSlop={8}
						className="py-3 active:opacity-70"
					>
						<Text className="text-sm font-semibold text-muted-foreground">Şimdilik geç</Text>
					</Pressable>
				) : (
					<Pressable
						onPress={() => setStep(1)}
						accessibilityRole="button"
						hitSlop={8}
						className="flex-row items-center gap-2 py-3 active:opacity-70"
					>
						<ArrowLeft size={16} color={colors.foreground} />
						<Text className="text-sm font-semibold text-foreground">Geri</Text>
					</Pressable>
				)}
				<Pressable
					onPress={() => (step === 1 ? setStep(2) : void save())}
					disabled={!next.ready || busy}
					accessibilityRole="button"
					accessibilityState={{ disabled: !next.ready || busy, busy }}
					className="flex-row items-center gap-2 rounded-xl bg-primary px-6 py-3.5 active:bg-primary/90 disabled:opacity-50"
				>
					{busy ? <ActivityIndicator size="small" color={colors.primaryForeground} /> : null}
					<Text className="text-sm font-bold text-primary-foreground">{next.label}</Text>
					{step === 1 ? <ArrowRight size={16} color={colors.primaryForeground} /> : null}
				</Pressable>
			</View>
		</ScrollView>
	);
}

export default function WelcomeScreen() {
	const router = useRouter();
	const user = useUser();
	return (
		<>
			<Stack.Screen options={{ title: 'Hoş geldin' }} />
			{user ? (
				<WelcomeSteps />
			) : (
				<View className="flex-1 justify-center">
					<EmptyState
						title="Önce giriş yap"
						description="Sınıfını kaydetmek için hesabına giriş yapmalısın."
						actionLabel="Giriş yap"
						onAction={() => router.push(withAppReturn('/giris', '/hosgeldin'))}
					/>
				</View>
			)}
		</>
	);
}
