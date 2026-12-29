import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MediaImage } from '@/components/features/deneme/media-image';
import { RichText } from '@/components/shared/rich-text';
import type { DenemeDetail, SonucOzeti } from '@/lib/deneme';
import { cn } from '@/lib/utils';

type Cevap = NonNullable<SonucOzeti['cevaplar']>[number];

function cevapDurumu({ verilen, dogru }: Cevap) {
	if (!verilen) return 'bos';
	return verilen === dogru ? 'dogru' : 'yanlis';
}

const DURUM = {
	dogru: { label: 'Doğru', box: 'border-success/50 bg-success/10', text: 'text-success' },
	yanlis: {
		label: 'Yanlış',
		box: 'border-destructive/50 bg-destructive/10',
		text: 'text-destructive',
	},
	bos: { label: 'Boş', box: 'border-border bg-muted', text: 'text-muted-foreground' },
};

/** The finished exam's questions by number; a tap shows one with its answers and solution. */
export function Cevaplarin({
	deneme,
	cevaplar,
	cozumler,
}: Readonly<{
	deneme: DenemeDetail;
	cevaplar: Cevap[];
	cozumler?: SonucOzeti['cozumler'];
}>) {
	const [open, setOpen] = useState<number | null>(null);
	const soru = deneme.sorular.find((item) => item.no === open);
	const cevap = cevaplar.find((item) => item.no === open);
	const cozum = cozumler?.find((item) => item.no === open)?.cozum;
	return (
		<View className="rounded-3xl border border-border bg-card p-5 shadow-sm shadow-black/5">
			<Text className="font-display text-lg tracking-tight text-foreground">
				Sorular ve cevapların
			</Text>
			<Text className="mt-1 text-sm text-muted-foreground">
				{cozumler?.length
					? 'Soruyu, doğru cevabını ve çözümünü görmek için numarasına dokun.'
					: 'Soruyu ve doğru cevabını görmek için numarasına dokun.'}
			</Text>
			<View className="mt-4 flex-row flex-wrap gap-2">
				{cevaplar.map((item) => {
					const durum = DURUM[cevapDurumu(item)];
					const selected = item.no === open;
					return (
						<Pressable
							key={item.no}
							testID={`answer-${item.no}`}
							onPress={() => setOpen(selected ? null : item.no)}
							accessibilityRole="button"
							accessibilityLabel={`${item.no}. soru, ${durum.label.toLowerCase()}`}
							accessibilityState={{ expanded: selected }}
							className={cn(
								'size-11 items-center justify-center rounded-xl border-2',
								durum.box,
								selected && 'border-foreground',
							)}
						>
							<Text className={cn('text-sm font-bold', durum.text)}>{item.no}</Text>
						</Pressable>
					);
				})}
			</View>
			{soru && cevap ? <SoruCevabi soru={soru} cevap={cevap} cozum={cozum} /> : null}
		</View>
	);
}

function SoruCevabi({
	soru,
	cevap,
	cozum,
}: Readonly<{
	soru: DenemeDetail['sorular'][number];
	cevap: Cevap;
	cozum?: NonNullable<SonucOzeti['cozumler']>[number]['cozum'];
}>) {
	const durum = DURUM[cevapDurumu(cevap)];
	return (
		<View className="mt-5 border-t border-border pt-4">
			<Text className="mb-3 text-sm font-semibold text-muted-foreground">
				{soru.no}. soru · <Text className={durum.text}>{durum.label}</Text>
			</Text>
			<RichText blocks={soru.metin} />
			{soru.gorsel ? <MediaImage media={soru.gorsel} className="mt-1" /> : null}
			<View className="mt-2 gap-2">
				{soru.secenekler.map((secenek) => {
					const dogru = secenek.harf === cevap.dogru;
					const verilen = secenek.harf === cevap.verilen;
					let not = '';
					if (dogru) not = verilen ? 'Senin cevabın, doğru' : 'Doğru cevap';
					else if (verilen) not = 'Senin cevabın';
					return (
						<View
							key={secenek.harf}
							className={cn(
								'flex-row items-start gap-3 rounded-xl border p-3',
								dogru && DURUM.dogru.box,
								verilen && !dogru && DURUM.yanlis.box,
								!dogru && !verilen && 'border-border',
							)}
						>
							<View className="size-7 shrink-0 items-center justify-center rounded-full bg-muted">
								<Text className="text-sm font-bold text-foreground">{secenek.harf}</Text>
							</View>
							<View className="flex-1">
								<Text className="text-base leading-6 text-foreground">{secenek.metin}</Text>
								{secenek.gorsel ? <MediaImage media={secenek.gorsel} className="mt-2" /> : null}
								{not ? (
									<Text
										className={cn(
											'mt-0.5 text-xs font-semibold',
											dogru ? 'text-success' : 'text-destructive',
										)}
									>
										{not}
									</Text>
								) : null}
							</View>
						</View>
					);
				})}
			</View>
			{cozum ? (
				<View testID="solution" className="mt-4 rounded-xl bg-muted p-4 pb-0">
					<Text className="mb-1 text-sm font-semibold text-foreground">Çözüm</Text>
					<RichText blocks={cozum} />
				</View>
			) : null}
		</View>
	);
}
