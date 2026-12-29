import { Text, View } from 'react-native';
import type { SonucOzeti } from '@/lib/deneme';
import { cn } from '@/lib/utils';

/** Colour of a success rate; the same limits as in the PDF report. */
function oranRengi(oran: number) {
	if (oran >= 75) return 'bg-success';
	return oran >= 50 ? 'bg-accent' : 'bg-destructive';
}

/** Success per topic, the weakest first: where the student should start. */
export function KonuAnalizi({
	konular,
}: Readonly<{ konular: NonNullable<SonucOzeti['konuSonuclari']> }>) {
	const named = konular.filter((konu) => konu.slug !== 'diger');
	if (!named.length) return null;
	const sorted = [...named].sort((a, b) => a.oran - b.oran || b.toplam - a.toplam);
	return (
		<View className="rounded-3xl border border-border bg-card p-5 shadow-sm shadow-black/5">
			<Text className="font-display text-lg tracking-tight text-foreground">Konu konu başarın</Text>
			<Text className="mt-1 text-sm text-muted-foreground">
				En çok eksiğin olan konu en üstte: çalışmaya oradan başla.
			</Text>
			<View className="mt-4 gap-4">
				{sorted.map((konu) => (
					<View key={konu.slug} accessible>
						<View className="flex-row items-baseline justify-between gap-3">
							<Text className="flex-1 text-sm font-medium text-foreground">{konu.ad}</Text>
							<Text className="text-sm text-muted-foreground">
								{konu.dogru}/{konu.toplam} doğru
							</Text>
						</View>
						<View className="mt-1.5 h-2 rounded-full bg-muted">
							<View
								className={cn('h-full min-w-2 rounded-full', oranRengi(konu.oran))}
								style={{ width: `${konu.oran}%` }}
							/>
						</View>
					</View>
				))}
			</View>
		</View>
	);
}
