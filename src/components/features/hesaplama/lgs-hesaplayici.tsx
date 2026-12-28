import { View } from 'react-native';
import { aracPath, DENEMELER_HREF } from '@/lib/hesaplama/araclar';
import { sayi } from '@/lib/hesaplama/bicim';
import { adetOku, dersNetleri } from '@/lib/hesaplama/girdi';
import {
	agirlikliNet,
	LGS_DERSLER,
	LGS_YANLIS_BOLEN,
	type LgsDers,
	type LgsNetler,
	lgsPuani,
} from '@/lib/hesaplama/lgs';
import {
	KartBasligi,
	KartKutusu,
	MetinDugmesi,
	SonucKutusu,
	SonucPaneli,
	SonucSatiri,
} from './alanlar';
import { useSayfaAc } from './baglanti';
import { DersSatiri, TemizleDugmesi, useCevapGirdisi } from './cevap-girdisi';

const OTURUMLAR = ['Sözel', 'Sayısal'] as const;

const hataMetni = (ders: LgsDers) =>
	`${ders.kisaAd} testinde ${ders.soru} soru var; doğru ve yanlış toplamı ${ders.soru}'yi geçemez.`;

/**
 * LGS calculator. `mod="puan"` shows the estimated score first; `mod="net"` shows the nets first
 * and links to the score screen.
 */
export function LgsHesaplayici({ mod }: Readonly<{ mod: 'puan' | 'net' }>) {
	const form = useCevapGirdisi();
	const { dersNet, hatalar } = dersNetleri(LGS_DERSLER, form.girdi, LGS_YANLIS_BOLEN);
	const netler = dersNet as LgsNetler;
	const goster = (value: number) => (hatalar.size === 0 ? sayi(value) : '–');
	const dolu = Object.values(form.girdi).some((c) => adetOku(c.dogru) > 0 || adetOku(c.yanlis) > 0);
	const Sonuc = mod === 'puan' ? PuanSonucu : NetSonucu;

	return (
		<View className="gap-5">
			<KartKutusu className="gap-6">
				{OTURUMLAR.map((oturum) => (
					<View key={oturum} className="gap-3">
						<KartBasligi metin={`${oturum} bölüm`} />
						{LGS_DERSLER.filter((ders) => ders.oturum === oturum).map((ders) => (
							<DersSatiri
								key={ders.id}
								ders={{ id: ders.id, ad: ders.kisaAd, soru: ders.soru }}
								altBilgi={`${ders.soru} soru · katsayı ${ders.katsayi}`}
								form={form}
								net={netler[ders.id]}
								hata={hatalar.has(ders.id) ? hataMetni(ders) : null}
							/>
						))}
					</View>
				))}
				<TemizleDugmesi onPress={form.temizle} disabled={!dolu} />
			</KartKutusu>

			<Sonuc
				toplamNet={goster(LGS_DERSLER.reduce((sum, ders) => sum + netler[ders.id], 0))}
				agirlikli={goster(agirlikliNet(netler))}
				puan={goster(lgsPuani(netler))}
			/>
		</View>
	);
}

type SonucProps = Readonly<{ toplamNet: string; agirlikli: string; puan: string }>;

function PuanSonucu({ toplamNet, agirlikli, puan }: SonucProps) {
	const sayfaAc = useSayfaAc();
	return (
		<View className="gap-3">
			<SonucPaneli
				etiket="Tahmini LGS puanı (500 üzerinden)"
				deger={puan}
				altBilgi="MEB'in formülüyle ve 2026 sınavının verileriyle yapılan bir tahmindir. Gerçek puan, o yılki sınavın ortalamasına ve standart sapmasına göre değişir."
			>
				<View className="flex-row gap-3">
					<SonucKutusu etiket="Toplam net" deger={toplamNet} ek="/ 90" />
					<SonucKutusu etiket="Ağırlıklı net" deger={agirlikli} ek="/ 270" />
				</View>
			</SonucPaneli>
			<MetinDugmesi
				rol="link"
				onPress={() => sayfaAc(DENEMELER_HREF)}
				metin="Netlerini bilmiyor musun? Ücretsiz bir deneme çöz, netin hemen çıksın."
			/>
		</View>
	);
}

function NetSonucu({ toplamNet, agirlikli, puan }: SonucProps) {
	const sayfaAc = useSayfaAc();
	return (
		<View className="gap-3">
			<SonucPaneli
				etiket="Toplam net (90 soru üzerinden)"
				deger={toplamNet}
				altBilgi="3 yanlış 1 doğruyu götürür: her testte net = doğru − yanlış ÷ 3."
			>
				<SonucSatiri etiket="Ağırlıklı net" deger={agirlikli} ek=" / 270" />
				<SonucSatiri etiket="Tahmini puan" deger={puan} />
			</SonucPaneli>
			<MetinDugmesi
				rol="link"
				onPress={() => sayfaAc(aracPath('lgs-puan-hesaplama'))}
				metin="Bu netlerle puanının nasıl hesaplandığını gör: LGS puan hesaplama"
			/>
		</View>
	);
}
