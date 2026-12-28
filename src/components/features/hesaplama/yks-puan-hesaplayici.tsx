import { useState } from 'react';
import { Text, View } from 'react-native';
import { sayi } from '@/lib/hesaplama/bicim';
import type { CevapGirdisi } from '@/lib/hesaplama/girdi';
import { AYT_TESTLERI, TYT_TESTLERI, type YksTest } from '@/lib/hesaplama/yks';
import {
	enIyiPuan,
	PUAN_TURLERI,
	PUAN_TURU_ADI,
	type PuanTuru,
	puanNetleri,
	siraTahmini,
	YKS_VERI_YILI,
	yksPuani,
	yuvarlakSira,
} from '@/lib/hesaplama/yks-puan';
import { cn, formatNumberTR } from '@/lib/utils';
import { KartBasligi, KartKutusu, SonucPaneli } from './alanlar';
import { useCevapGirdisi } from './cevap-girdisi';
import { DiplomaAlani, useDiploma } from './diploma-alani';
import { OturumSecici, YksGirisFormu, yksNetleri } from './yks-girdi';

const OTURUMLAR = ['TYT', 'AYT', 'YDT'] as const;
type Oturum = (typeof OTURUMLAR)[number];

const YDT_TESTI: YksTest = {
	id: 'ydt',
	ad: 'Yabancı Dil Testi',
	dersler: [{ id: 'ydt', ad: 'Yabancı Dil', soru: 80 }],
};

const TESTLER: Record<Oturum, readonly YksTest[]> = {
	TYT: TYT_TESTLERI,
	AYT: AYT_TESTLERI,
	YDT: [YDT_TESTI],
};

const TUM_TESTLER = [...TYT_TESTLERI, ...AYT_TESTLERI, YDT_TESTI];

type Puanlar = Record<PuanTuru, number | null>;

function hesapla(girdi: CevapGirdisi) {
	const { dersNet, hatalar } = yksNetleri(TUM_TESTLER, girdi);
	const netler = puanNetleri(dersNet, TUM_TESTLER);
	const puanlar = Object.fromEntries(
		PUAN_TURLERI.map((tur) => [tur, yksPuani(tur, netler).puan]),
	) as Puanlar;
	return { dersNet, hatalar, puanlar };
}

export function YksPuanHesaplayici() {
	const [oturum, setOturum] = useState<Oturum>('TYT');
	const form = useCevapGirdisi();
	const diploma = useDiploma();
	const { dersNet, hatalar, puanlar } = hesapla(form.girdi);
	const enIyi = enIyiPuan(puanlar);
	const gecerli = hatalar.size === 0;

	return (
		<View className="gap-5">
			<OturumSecici oturumlar={OTURUMLAR} oturum={oturum} onChange={setOturum} />
			<YksGirisFormu
				testler={TESTLER[oturum]}
				form={form}
				dersNet={dersNet}
				hatalar={hatalar}
				ust={
					oturum === 'AYT' ? (
						<Text className="text-sm leading-relaxed text-muted-foreground">
							Yalnızca girdiğin testleri doldur; boş testler puana 0 net olarak girer.
						</Text>
					) : null
				}
			/>

			<KartKutusu className="gap-3">
				<KartBasligi metin="Yerleştirme puanı için (isteğe bağlı)" />
				<Text className="text-sm leading-relaxed text-muted-foreground">
					Diploma notunu girersen OBP katkısı eklenmiş yerleştirme puanını da görürsün.
				</Text>
				<DiplomaAlani
					form={diploma}
					yerlestiMetni="Geçen yılki YKS ile bir programa yerleştim (OBP katsayısı yarıya iner)"
				/>
			</KartKutusu>

			<SonucPaneli
				etiket={`Tahmini ${PUAN_TURU_ADI[enIyi.tur]}`}
				deger={gecerli && enIyi.puan !== null ? sayi(enIyi.puan) : '–'}
				altBilgi={`${YKS_VERI_YILI} YKS verileriyle yapılmış bir tahmindir, ÖSYM'nin resmî sonucu değildir.`}
			>
				<PuanTablosu puanlar={gecerli ? puanlar : null} obpKatkisi={diploma.sonuc?.katki ?? null} />
			</SonucPaneli>

			{gecerli && puanlar.TYT === null ? (
				<Text className="text-sm leading-relaxed text-muted-foreground">
					ÖSYM, puanları yalnızca TYT'de Türkçe ya da Temel Matematik testinden en az 0,5 net yapan
					adaylar için hesaplar.
				</Text>
			) : null}
		</View>
	);
}

function PuanTablosu({
	puanlar,
	obpKatkisi,
}: Readonly<{ puanlar: Puanlar | null; obpKatkisi: number | null }>) {
	const siraBasligi = `${YKS_VERI_YILI} sırası`;
	return (
		<View accessibilityLabel="Puan türlerine göre tahmini puan ve sıralama">
			<PuanSatiri
				baslik
				tur="Puan türü"
				puan="Puan"
				obpli={obpKatkisi === null ? null : '+ OBP'}
				sira={`${siraBasligi}*`}
			/>
			{PUAN_TURLERI.map((tur) => {
				const puan = puanlar?.[tur] ?? null;
				const goster = (metin: (value: number) => string) => (puan === null ? '–' : metin(puan));
				return (
					<PuanSatiri
						key={tur}
						tur={PUAN_TURU_ADI[tur]}
						puan={goster(sayi)}
						obpli={obpKatkisi === null ? null : goster((value) => sayi(value + obpKatkisi))}
						sira={goster(
							(value) => `~${formatNumberTR(yuvarlakSira(siraTahmini(tur, value).ustunde))}`,
						)}
					/>
				);
			})}
			<Text className="mt-3 text-xs leading-relaxed text-bone/70">
				* {YKS_VERI_YILI}'da bu puanı ya da daha yükseğini alan yaklaşık aday sayısı (ÖSYM'nin sınav
				puanı dağılımı, OBP eklenmeden).
				{obpKatkisi === null ? null : ` OBP katkısı: ${sayi(obpKatkisi)} puan.`}
			</Text>
		</View>
	);
}

function PuanSatiri({
	tur,
	puan,
	obpli,
	sira,
	baslik = false,
}: Readonly<{ tur: string; puan: string; obpli: string | null; sira: string; baslik?: boolean }>) {
	const okunan = [
		tur,
		`puan ${puan}`,
		obpli && `OBP ile ${obpli}`,
		`${YKS_VERI_YILI} sırası ${sira}`,
	];
	const yazi = baslik ? 'text-xs font-semibold text-bone/70' : 'text-sm text-bone';
	return (
		<View
			accessible
			accessibilityLabel={baslik ? undefined : okunan.filter(Boolean).join(', ')}
			className={cn('flex-row items-center gap-2 py-2', !baslik && 'border-t border-bone/15')}
		>
			<Text className={cn('flex-1', yazi, !baslik && 'text-bone/85')}>{tur}</Text>
			<Text className={cn('w-14 text-right', yazi, !baslik && 'font-bold')}>{puan}</Text>
			{obpli === null ? null : <Text className={cn('w-14 text-right', yazi)}>{obpli}</Text>}
			<Text className={cn('w-20 text-right', yazi)}>{sira}</Text>
		</View>
	);
}
