import { CheckCircle2, Flag } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { FilterChips } from '@/components/shared/filter-chips';
import { Field, FormButton, FormMessage } from '@/components/shared/form';
import { trackDeneme } from '@/lib/analytics-events';
import {
	DenemeApiError,
	type DenemeDetail,
	HATA_ACIKLAMA_SINIRI,
	HATA_NEDENLERI,
	type HataNedeni,
	reportQuestion,
} from '@/lib/deneme';
import { useThemeColors } from '@/lib/theme';

const NEDENLER = [...HATA_NEDENLERI];

/**
 * "Bu soruda hata var": a short form that opens in place. During the exam it is about the
 * question on screen (`soruNo`); on the result screen the student picks the question.
 */
export function HataBildir({
	deneme,
	soruNo,
}: Readonly<{ deneme: DenemeDetail; soruNo?: number }>) {
	const colors = useThemeColors();
	const [open, setOpen] = useState(false);
	const [secilen, setSecilen] = useState(soruNo ? String(soruNo) : '');
	const [neden, setNeden] = useState<HataNedeni | ''>('');
	const [aciklama, setAciklama] = useState('');
	const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
	const [error, setError] = useState<string | null>(null);

	const submit = async () => {
		if (!secilen || !neden) {
			setError(secilen ? 'Hatanın ne olduğunu seç.' : 'Hangi soru olduğunu seç.');
			return;
		}
		setStatus('sending');
		setError(null);
		try {
			await reportQuestion(deneme.slug, { soruNo: Number(secilen), neden, aciklama });
			trackDeneme('soru_hata_bildirimi', deneme.baslik, { soru: Number(secilen), neden });
			setStatus('sent');
		} catch (cause) {
			setError(
				cause instanceof DenemeApiError ? cause.message : 'Bağlantı sorunu, lütfen tekrar dene.',
			);
			setStatus('idle');
		}
	};

	if (status === 'sent') {
		return (
			<View accessibilityLiveRegion="polite" className="flex-row items-start gap-2 px-1">
				<CheckCircle2 size={18} color={colors.success} />
				<Text className="flex-1 text-sm leading-5 text-foreground">
					Teşekkürler, {secilen}. soru için bildirimin ulaştı. Hata varsa soruyu düzeltip deneme
					sayfasına tarihiyle not düşeceğiz.
				</Text>
			</View>
		);
	}

	return (
		<View>
			<Pressable
				testID="question-report"
				onPress={() => setOpen((value) => !value)}
				accessibilityRole="button"
				accessibilityState={{ expanded: open }}
				className="min-h-11 flex-row items-center gap-1.5 self-start px-1 active:opacity-70"
			>
				<Flag size={16} color={colors.mutedForeground} />
				<Text className="text-sm text-muted-foreground underline">
					{soruNo ? 'Bu soruda hata var' : 'Bir soruda hata mı var?'}
				</Text>
			</Pressable>
			{open ? (
				<View className="mt-2 gap-4 rounded-2xl border border-border bg-card p-4">
					{soruNo ? null : (
						<FilterChips
							label="Hangi soru?"
							options={deneme.sorular.map(({ no }) => ({ value: String(no), label: String(no) }))}
							value={secilen}
							onChange={setSecilen}
						/>
					)}
					<FilterChips
						label="Hata ne?"
						options={NEDENLER}
						value={neden}
						onChange={(value) => setNeden(value as HataNedeni)}
					/>
					<Field
						label="Kısaca anlat (isteğe bağlı)"
						value={aciklama}
						onChangeText={setAciklama}
						maxLength={HATA_ACIKLAMA_SINIRI}
						multiline
					/>
					<FormMessage text={error} />
					<FormButton
						testID="question-report-send"
						label="Bildir"
						busy={status === 'sending'}
						onPress={() => void submit()}
					/>
				</View>
			) : null}
		</View>
	);
}
