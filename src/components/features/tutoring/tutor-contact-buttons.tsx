import { MessageCircle, Phone } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { trackTutorLead } from '@/lib/analytics-events';
import type { ApiTutoringProfile } from '@/lib/api';
import { openExternalUrl } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import { cn, telUrl, tutorWhatsappMessage, whatsappUrl } from '@/lib/utils';

/** WhatsApp (pre-filled message) and call buttons for a tutor. Renders nothing without a phone. */
export function TutorContactButtons({
	tutor,
	fallbackPhone = null,
	compact = false,
}: Readonly<{
	tutor: ApiTutoringProfile;
	fallbackPhone?: string | null;
	compact?: boolean;
}>) {
	const colors = useThemeColors();
	const phone = tutor.phone || fallbackPhone;
	const whatsapp = whatsappUrl(phone, tutorWhatsappMessage(tutor.name));
	const tel = telUrl(phone);
	if (!whatsapp && !tel) return null;

	return (
		<View className="flex-row gap-2">
			{whatsapp ? (
				<Pressable
					accessibilityRole="link"
					onPress={(event) => {
						event.stopPropagation();
						trackTutorLead('whatsapp', tutor.name);
						openExternalUrl(whatsapp);
					}}
					className={cn(
						'flex-1 flex-row items-center justify-center gap-2 rounded-full bg-[#25D366] active:opacity-80',
						compact ? 'py-2.5' : 'py-3.5',
					)}
				>
					<MessageCircle size={compact ? 16 : 20} color="#171a15" />
					<Text className="text-sm font-bold text-ink">WhatsApp'tan Yaz</Text>
				</Pressable>
			) : null}
			{tel ? (
				<Pressable
					accessibilityRole="link"
					onPress={(event) => {
						event.stopPropagation();
						trackTutorLead('phone', tutor.name);
						openExternalUrl(tel);
					}}
					className={cn(
						'flex-row items-center justify-center gap-2 rounded-xl border border-input bg-card active:bg-muted',
						compact ? 'px-4 py-2.5' : 'flex-1 py-3.5',
					)}
				>
					<Phone size={compact ? 16 : 20} color={colors.foreground} />
					<Text className="text-sm font-bold text-foreground">Ara</Text>
				</Pressable>
			) : null}
		</View>
	);
}
