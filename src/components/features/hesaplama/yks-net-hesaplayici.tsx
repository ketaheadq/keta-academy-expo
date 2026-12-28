import { useState } from 'react';
import { Text, View } from 'react-native';
import { sayi } from '@/lib/hesaplama/bicim';
import { AYT_TESTLERI, TYT_TESTLERI, type YksTest } from '@/lib/hesaplama/yks';
import { tytHesaplanir } from '@/lib/hesaplama/yks-puan';
import { SonucPaneli } from './alanlar';
import { useCevapGirdisi } from './cevap-girdisi';
import { OturumSecici, testNeti, YksGirisFormu, yksNetleri } from './yks-girdi';

const OTURUMLAR = ['TYT', 'AYT'] as const;
type Oturum = (typeof OTURUMLAR)[number];

const TESTLER: Record<Oturum, readonly YksTest[]> = { TYT: TYT_TESTLERI, AYT: AYT_TESTLERI };
const TOPLAM_SORU: Record<Oturum, number> = { TYT: 120, AYT: 160 };

export function YksNetHesaplayici() {
	const [oturum, setOturum] = useState<Oturum>('TYT');
	const form = useCevapGirdisi();
	const testler = TESTLER[oturum];
	const { dersNet, hatalar } = yksNetleri(testler, form.girdi);
	const goster = (value: number) => (hatalar.size === 0 ? sayi(value) : '–');
	const toplamNet = testler.reduce((acc, test) => acc + testNeti(test, dersNet), 0);

	return (
		<View className="gap-5">
			<OturumSecici oturumlar={OTURUMLAR} oturum={oturum} onChange={setOturum} />
			<YksGirisFormu testler={testler} form={form} dersNet={dersNet} hatalar={hatalar} />
			<SonucPaneli
				etiket={`${oturum} toplam net (${TOPLAM_SORU[oturum]} soru üzerinden)`}
				deger={goster(toplamNet)}
				altBilgi="4 yanlış 1 doğruyu götürür: net = doğru − yanlış ÷ 4."
			>
				<View className="gap-1.5">
					{testler.map((test) => (
						<View key={test.id} accessible className="flex-row justify-between gap-3">
							<Text className="flex-1 text-sm text-bone/80">{test.ad}</Text>
							<Text className="text-sm font-bold text-bone">{goster(testNeti(test, dersNet))}</Text>
						</View>
					))}
				</View>
			</SonucPaneli>
			{oturum === 'TYT' && !tytHesaplanir(dersNet) ? (
				<Text className="text-sm leading-relaxed text-muted-foreground">
					ÖSYM, TYT puanını yalnızca Türkçe ya da Temel Matematik testinden en az 0,5 net yapan
					adaylar için hesaplar.
				</Text>
			) : null}
		</View>
	);
}
