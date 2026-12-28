import { useState } from 'react';
import { sayiOku, yuzlukMu } from '@/lib/hesaplama/girdi';
import { obpHesapla } from '@/lib/hesaplama/yks';
import { OnayKutusu, SayiAlani } from './alanlar';

/** The diploma score, whether last year's YKS placed the student, and the OBP they give. */
export function useDiploma() {
	const [diploma, setDiploma] = useState('');
	const [yerlesti, setYerlesti] = useState(false);
	const not = sayiOku(diploma);
	const sonuc = yuzlukMu(not) ? obpHesapla(not, yerlesti) : null;
	return { diploma, setDiploma, yerlesti, setYerlesti, not, sonuc };
}

export function DiplomaAlani({
	form,
	yerlestiMetni,
}: Readonly<{ form: ReturnType<typeof useDiploma>; yerlestiMetni: string }>) {
	return (
		<>
			<SayiAlani
				alan="diploma"
				label="Diploma notu (100 üzerinden)"
				value={form.diploma}
				onChange={form.setDiploma}
				max={100}
				ondalik
				placeholder="Örn. 87,45"
				invalid={form.diploma !== '' && form.sonuc === null}
			/>
			<OnayKutusu
				alan="yerlesti"
				label={yerlestiMetni}
				checked={form.yerlesti}
				onChange={form.setYerlesti}
			/>
		</>
	);
}
