import { CheckCircle2, Gift, XCircle } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MisafirKazanci } from '@/components/features/puan/kazanc';
import { Pop, Reveal } from '@/components/shared/motion';
import { useAsync } from '@/hooks/use-async';
import {
	answerBlogSorusu,
	type BlogCevabi,
	type BlogSorusu,
	getBlogSorusu,
	PUAN,
} from '@/lib/puan';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { useJWT } from '@/stores/auth-store';
import { refreshPuan } from '@/stores/puan-store';

/**
 * The surprise at the end of a post: one question about it, for points. Nothing above mentions
 * it, and it is asked for only once the reader gets here. Without it the post simply ends.
 */
export function BlogSurpriz({ documentId }: Readonly<{ documentId: string }>) {
	const jwt = useJWT();
	const { data: soru } = useAsync(() => getBlogSorusu(documentId, jwt), [documentId, jwt]);
	if (!soru) return null;
	return (
		<Reveal>
			<View className="mt-8">
				<Surprise soru={soru} documentId={documentId} jwt={jwt} />
			</View>
		</Reveal>
	);
}

function Surprise({
	soru,
	documentId,
	jwt,
}: Readonly<{ soru: BlogSorusu; documentId: string; jwt: string | null }>) {
	switch (soru.durum) {
		case 'misafir':
			return (
				<MisafirKazanci
					text={`Sona geldin! Üyelere burada ${PUAN.blog} puanlık sürpriz bir soru çıkıyor.`}
				/>
			);
		case 'sinir':
			return <Note text="Bugünün sürprizlerini topladın. Bu yazınınki yarın da burada." />;
		case 'cevaplandi':
			return soru.puan > 0 ? (
				<Note text={`Bu yazının sürprizinden ${soru.puan} puan aldın.`} />
			) : null;
		default:
			return jwt ? <Question soru={soru} documentId={documentId} jwt={jwt} /> : null;
	}
}

function Note({ text }: Readonly<{ text: string }>) {
	return (
		<Text className="rounded-2xl bg-secondary px-4 py-3 text-sm leading-5 text-secondary-foreground">
			{text}
		</Text>
	);
}

function Question({
	soru,
	documentId,
	jwt,
}: Readonly<{ soru: Extract<BlogSorusu, { durum: 'acik' }>; documentId: string; jwt: string }>) {
	const colors = useThemeColors();
	const [secilen, setSecilen] = useState<number | null>(null);
	const [cevap, setCevap] = useState<BlogCevabi | null>(null);
	const [hata, setHata] = useState(false);

	const answer = async (id: number) => {
		setSecilen(id);
		setHata(false);
		try {
			setCevap(await answerBlogSorusu(documentId, id, jwt));
			refreshPuan();
		} catch {
			setSecilen(null);
			setHata(true);
		}
	};

	return (
		<View className="rounded-3xl border-2 border-accent/60 bg-accent/10 p-5">
			<View className="flex-row items-center gap-2">
				<Pop delay={200}>
					<Gift size={20} color={colors.accent} />
				</Pop>
				<Text className="text-sm font-bold text-foreground">
					Sürpriz! Doğru bilirsen {PUAN.blog} puan
				</Text>
			</View>
			<Text
				accessibilityRole="header"
				className="mt-3 font-display text-xl leading-7 tracking-tight text-foreground"
			>
				{soru.soru}
			</Text>
			<View className="mt-4 gap-2">
				{soru.secenekler.map((secenek) => {
					const right = cevap?.dogruSecenek === secenek.id;
					const wrong = cevap !== null && !right && secilen === secenek.id;
					return (
						<Pressable
							key={secenek.id}
							testID={`surprise-option-${secenek.id}`}
							disabled={secilen !== null}
							onPress={() => void answer(secenek.id)}
							accessibilityRole="button"
							accessibilityState={{ disabled: secilen !== null, selected: secilen === secenek.id }}
							className={cn(
								'min-h-12 flex-row items-center gap-3 rounded-xl border border-border bg-card px-4 py-2.5 active:bg-muted',
								secilen === secenek.id && !cevap && 'border-primary',
								right && 'border-success bg-success/10',
								wrong && 'border-destructive bg-destructive/10',
							)}
						>
							<Text className="flex-1 text-base font-medium text-foreground">{secenek.metin}</Text>
							{right ? (
								<CheckCircle2 size={20} color={colors.success} accessibilityLabel="Doğru cevap" />
							) : null}
							{wrong ? (
								<XCircle size={20} color={colors.destructive} accessibilityLabel="Senin cevabın" />
							) : null}
						</Pressable>
					);
				})}
			</View>
			{cevap ? (
				<View accessibilityLiveRegion="polite" className="mt-4 gap-1">
					<Text className="font-bold text-foreground">
						{cevap.dogru ? `Doğru! +${cevap.puan} puan kazandın.` : 'Bu sefer olmadı.'}
					</Text>
					{cevap.aciklama ? (
						<Text className="leading-6 text-muted-foreground">{cevap.aciklama}</Text>
					) : null}
				</View>
			) : null}
			{hata ? (
				<Text accessibilityRole="alert" className="mt-4 text-sm text-destructive">
					Cevabın gönderilemedi, tekrar dene.
				</Text>
			) : null}
		</View>
	);
}
