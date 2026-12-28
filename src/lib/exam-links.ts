import type { DenemeSummary } from '@/lib/deneme';

/** The score calculator that fits an exam's type; school exams have none. */
export function hesaplamaLinkFor(sinavTuru: DenemeSummary['sinavTuru']) {
	if (sinavTuru === 'LGS') {
		return {
			before: 'Netlerinle tahmini puanını görmek için',
			label: 'LGS puan hesaplama',
			path: '/hesaplama/lgs-puan-hesaplama',
		};
	}
	if (sinavTuru === 'Okul') return null;
	return {
		before: 'Netlerinle tahmini puanını ve sıralamanı görmek için',
		label: 'YKS puan hesaplama',
		path: '/hesaplama/yks-puan-hesaplama',
	};
}
