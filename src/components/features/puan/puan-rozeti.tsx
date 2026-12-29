import { useRouter } from 'expo-router';
import { Flame, Sparkles } from 'lucide-react-native';
import { Pressable, Text } from 'react-native';
import { useThemeColors } from '@/lib/theme';
import { formatNumberTR } from '@/lib/utils';
import { usePuan } from '@/stores/puan-store';

/** The member's points and streak on the profile's dark card; opens the screen that explains them. */
export function PuanRozeti() {
	const router = useRouter();
	const colors = useThemeColors();
	const { ozet } = usePuan();
	if (!ozet) return null;
	const toplam = formatNumberTR(ozet.toplam);
	return (
		<Pressable
			onPress={() => router.push('/derslerim')}
			accessibilityRole="link"
			accessibilityLabel={`${toplam} puan${ozet.seri ? `, ${ozet.seri} haftalık seri` : ''}`}
			hitSlop={8}
			className="mt-4 flex-row items-center gap-1.5 rounded-full border border-bone/15 bg-bone/10 px-4 py-2 active:bg-bone/20"
		>
			<Sparkles size={16} color={colors.accent} />
			<Text className="text-sm font-bold text-bone">{toplam} puan</Text>
			{ozet.seri > 0 ? (
				<>
					<Flame size={16} color={colors.accent} />
					<Text className="text-sm font-bold text-bone">{ozet.seri} hafta</Text>
				</>
			) : null}
		</Pressable>
	);
}
