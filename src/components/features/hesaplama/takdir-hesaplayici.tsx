import { Plus, X } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';
import { sayi } from '@/lib/hesaplama/bicim';
import { sayiOku } from '@/lib/hesaplama/girdi';
import { agirlikliOrtalama, type Belge, belge } from '@/lib/hesaplama/okul';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { HataMetni, KartKutusu, KucukNot, SayiAlani, SonucPaneli } from './alanlar';

interface Satir {
	key: number;
	ad: string;
	saat: string;
	puan: string;
}

type SatirAlani = 'ad' | 'saat' | 'puan';

let nextKey = 0;
const yeniSatir = (ad = ''): Satir => ({ key: nextKey++, ad, saat: '', puan: '' });

const BASLANGIC = [
	'Türkçe',
	'Matematik',
	'Fen Bilimleri',
	'Sosyal Bilgiler / İnkılap',
	'İngilizce',
	'Din Kültürü',
];

const BELGE_ADI = { takdir: 'Takdir belgesi', tesekkur: 'Teşekkür belgesi' } as const;

function sonucAciklamasi(ortalama: number | null, sonucBelge: Belge): string {
	if (ortalama === null) return 'En az bir dersin saatini ve puanını gir.';
	if (sonucBelge) return `${BELGE_ADI[sonucBelge]} puanına ulaşıyorsun.`;
	return 'Teşekkür belgesi için ortalamanın en az 70 olması gerekir.';
}

/** "Takdire 3,5 puan kaldı.", or null when there is nothing further to reach. */
function kalanMetni(ortalama: number | null, sonucBelge: Belge): string | null {
	if (ortalama === null || sonucBelge === 'takdir') return null;
	if (sonucBelge === 'tesekkur') return `Takdire ${sayi(85 - ortalama)} puan kaldı.`;
	return `Teşekküre ${sayi(70 - ortalama)} puan kaldı.`;
}

export function TakdirHesaplayici() {
	const colors = useThemeColors();
	const [satirlar, setSatirlar] = useState<Satir[]>(() => BASLANGIC.map((ad) => yeniSatir(ad)));

	const ortalama = agirlikliOrtalama(
		satirlar.map((satir) => ({ saat: sayiOku(satir.saat), puan: sayiOku(satir.puan) })),
	);
	const dusukler = satirlar.filter((satir) => satir.saat !== '' && sayiOku(satir.puan) < 50);
	const sonucBelge = ortalama === null ? null : belge(ortalama);
	const kalan = kalanMetni(ortalama, sonucBelge);

	const guncelle = (key: number, alan: SatirAlani, value: string) =>
		setSatirlar((prev) =>
			prev.map((satir) => (satir.key === key ? { ...satir, [alan]: value } : satir)),
		);

	return (
		<View className="gap-5">
			<KartKutusu>
				<View className="mb-2 flex-row items-end gap-2">
					<Text className="flex-1 text-xs font-semibold text-muted-foreground">Ders</Text>
					<Text className="w-14 text-xs font-semibold text-muted-foreground">Haftalık saat</Text>
					<Text className="w-16 text-xs font-semibold text-muted-foreground">Puan</Text>
					<View className="w-9" />
				</View>
				<View className="gap-2.5">
					{satirlar.map((satir, index) => (
						<TakdirSatiri
							key={satir.key}
							satir={satir}
							sira={index + 1}
							onChange={(alan, value) => guncelle(satir.key, alan, value)}
							onSil={() => setSatirlar((prev) => prev.filter((s) => s.key !== satir.key))}
						/>
					))}
				</View>
				<Pressable
					testID="hesap-ders-ekle"
					accessibilityRole="button"
					onPress={() => setSatirlar((prev) => [...prev, yeniSatir()])}
					className="my-4 min-h-11 flex-row items-center gap-2 self-start rounded-full border border-input bg-card px-4 active:bg-muted"
				>
					<Plus size={16} color={colors.foreground} />
					<Text className="text-sm font-semibold text-foreground">Ders ekle</Text>
				</Pressable>
				<KucukNot metin="Haftalık ders saatlerini karnende ya da e-Okul'da görebilirsin. Puan olarak o dersin dönem puanını gir; saat ya da puanı boş kalan dersler hesaba katılmaz." />
			</KartKutusu>

			<SonucPaneli
				etiket="Ağırlıklı ortalama"
				deger={ortalama === null ? '–' : sayi(ortalama)}
				altBilgi={sonucAciklamasi(ortalama, sonucBelge)}
			>
				{kalan ? <Text className="text-sm text-bone/90">{kalan}</Text> : null}
			</SonucPaneli>

			{dusukler.length > 0 ? (
				<HataMetni
					metin={`50'nin altında puanın olan ders var (${dusukler
						.map((satir) => satir.ad || 'adsız ders')
						.join(', ')}). Lisede belge için tüm derslerden başarılı olmak gerekir.`}
				/>
			) : null}
		</View>
	);
}

function TakdirSatiri({
	satir,
	sira,
	onChange,
	onSil,
}: Readonly<{
	satir: Satir;
	sira: number;
	onChange: (alan: SatirAlani, value: string) => void;
	onSil: () => void;
}>) {
	const colors = useThemeColors();
	const ad = satir.ad || `${sira}. ders`;
	return (
		<View className="flex-row items-center gap-2">
			<TextInput
				testID={`hesap-ad-${sira}`}
				accessibilityLabel={`${sira}. dersin adı`}
				value={satir.ad}
				onChangeText={(value) => onChange('ad', value)}
				placeholder="Ders adı"
				placeholderTextColor={colors.mutedForeground}
				selectionColor={colors.primary}
				className={cn(
					'h-12 min-w-0 flex-1 rounded-xl border border-input bg-background px-3 py-0 text-sm text-foreground',
					Platform.select({ web: 'outline-none' }),
				)}
			/>
			<SayiAlani
				className="w-14"
				alan={`saat-${sira}`}
				label={`${ad} haftalık ders saati`}
				gizliEtiket
				value={satir.saat}
				onChange={(value) => onChange('saat', value)}
				max={20}
				placeholder="saat"
			/>
			<SayiAlani
				className="w-16"
				alan={`puan-${sira}`}
				label={`${ad} puanı`}
				gizliEtiket
				value={satir.puan}
				onChange={(value) => onChange('puan', value)}
				max={100}
				ondalik
				placeholder="puan"
			/>
			<Pressable
				testID={`hesap-sil-${sira}`}
				accessibilityRole="button"
				accessibilityLabel={`${ad} satırını sil`}
				onPress={onSil}
				hitSlop={4}
				className="h-11 w-9 items-center justify-center rounded-full active:bg-muted"
			>
				<X size={16} color={colors.mutedForeground} />
			</Pressable>
		</View>
	);
}
