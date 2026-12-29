import { useRouter } from 'expo-router';
import { Check, CheckCircle2, Send } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { FilterChips } from '@/components/shared/filter-chips';
import {
	EMAIL_INPUT,
	Field,
	type FieldRef,
	FormButton,
	FormMessage,
} from '@/components/shared/form';
import { isEmail } from '@/lib/account';
import { ILETISIM_KATEGORILERI, type IletisimKategori, sendContactMessage } from '@/lib/contact';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { useJWT } from '@/stores/auth-store';

const KATEGORILER = [...ILETISIM_KATEGORILERI];
const MESAJ_MIN = 10;

const EMPTY = { adSoyad: '', eposta: '', telefon: '', konu: '', mesaj: '' };

function formProblem(form: typeof EMPTY, kvkkOnayi: boolean): string | null {
	if (!form.adSoyad.trim()) return 'Adınızı ve soyadınızı yazın.';
	if (!isEmail(form.eposta.trim())) return 'Geçerli bir e-posta adresi yazın.';
	if (!form.konu.trim()) return 'Mesajınızın konusunu yazın.';
	if (form.mesaj.trim().length < MESAJ_MIN) return `Mesajınız en az ${MESAJ_MIN} karakter olmalı.`;
	return kvkkOnayi ? null : 'Göndermeden önce aydınlatma metni kutusunu işaretleyin.';
}

/** Writes to the team without leaving the app; the site stores the message and e-mails it on. */
export function ContactForm() {
	const router = useRouter();
	const colors = useThemeColors();
	const jwt = useJWT();
	const [kategori, setKategori] = useState<IletisimKategori>('genel');
	const [form, setForm] = useState(EMPTY);
	const [kvkkOnayi, setKvkkOnayi] = useState(false);
	const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
	const [problem, setProblem] = useState<string | null>(null);
	const epostaRef = useRef<FieldRef>(null);
	const telefonRef = useRef<FieldRef>(null);
	const mesajRef = useRef<FieldRef>(null);

	/** The props that tie an input to its field in the form. */
	const bind = (name: keyof typeof EMPTY) => ({
		value: form[name],
		onChangeText: (value: string) => setForm((now) => ({ ...now, [name]: value })),
	});

	const submit = async () => {
		const invalid = formProblem(form, kvkkOnayi);
		setProblem(invalid);
		if (invalid) return;
		setStatus('sending');
		const failed = await sendContactMessage({ ...form, kategori, kvkkOnayi }, jwt);
		setProblem(failed);
		setStatus(failed ? 'idle' : 'sent');
		if (failed) return;
		setForm(EMPTY);
		setKvkkOnayi(false);
	};

	if (status === 'sent') {
		return (
			<View
				accessibilityLiveRegion="polite"
				className="items-center gap-3 rounded-3xl border border-border bg-card p-6"
			>
				<CheckCircle2 size={40} color={colors.success} />
				<Text className="font-display text-lg tracking-tight text-foreground">
					Mesajınız Gönderildi!
				</Text>
				<Text className="text-center text-sm text-muted-foreground">
					Teşekkür ederiz. 24 saat içinde size dönüş yapacağız.
				</Text>
				<FormButton outline label="Yeni mesaj yaz" onPress={() => setStatus('idle')} />
			</View>
		);
	}

	return (
		<View className="gap-4 rounded-3xl border border-border bg-card p-5">
			<View className="gap-1">
				<Text className="font-display text-lg tracking-tight text-foreground">
					Bize Mesaj Gönderin
				</Text>
				<Text className="text-sm leading-5 text-muted-foreground">
					Formu doldurarak bizimle iletişime geçebilirsiniz. En kısa sürede size dönüş yapacağız.
				</Text>
			</View>
			<FilterChips
				label="Konu Kategorisi"
				options={KATEGORILER}
				value={kategori}
				onChange={(value) => setKategori(value as IletisimKategori)}
			/>
			<Field
				label="Ad Soyad"
				autoComplete="name"
				textContentType="name"
				autoCapitalize="words"
				maxLength={100}
				{...bind('adSoyad')}
				next={epostaRef}
			/>
			<Field
				ref={epostaRef}
				label="E-posta"
				{...EMAIL_INPUT}
				{...bind('eposta')}
				next={telefonRef}
			/>
			{/* A phone pad has no "next" key, so this field is left by tapping the one after it. */}
			<Field
				ref={telefonRef}
				label="Telefon (isteğe bağlı)"
				autoComplete="tel"
				textContentType="telephoneNumber"
				keyboardType="phone-pad"
				{...bind('telefon')}
			/>
			<Field label="Konu" maxLength={150} {...bind('konu')} next={mesajRef} />
			<Field ref={mesajRef} label="Mesaj" multiline maxLength={5000} {...bind('mesaj')} />
			<Pressable
				accessibilityRole="checkbox"
				accessibilityLabel="KVKK aydınlatma metnini okudum ve anladım"
				accessibilityState={{ checked: kvkkOnayi }}
				aria-checked={kvkkOnayi}
				onPress={() => setKvkkOnayi((value) => !value)}
				hitSlop={6}
				className="flex-row items-start gap-2.5 active:opacity-70"
			>
				<View
					className={cn(
						'mt-0.5 size-5 items-center justify-center rounded border-2',
						kvkkOnayi ? 'border-primary bg-primary' : 'border-input bg-card',
					)}
				>
					{kvkkOnayi ? <Check size={14} color={colors.primaryForeground} strokeWidth={3} /> : null}
				</View>
				<Text className="flex-1 text-sm leading-5 text-foreground">
					Mesajım için paylaştığım bilgilerin işlenmesine ilişkin{' '}
					<Text
						className="text-primary underline"
						onPress={() => router.push('/gizlilik-politikasi')}
					>
						KVKK aydınlatma metnini
					</Text>{' '}
					okudum ve anladım.
				</Text>
			</Pressable>
			<FormMessage text={problem} />
			<FormButton
				testID="contact-send"
				label="Mesajı Gönder"
				icon={<Send size={16} color={colors.primaryForeground} />}
				busy={status === 'sending'}
				onPress={() => void submit()}
			/>
		</View>
	);
}
