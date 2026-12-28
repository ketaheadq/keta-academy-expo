import type { Hedef, StudentProfile } from '@/lib/auth';

export const GRADES = [5, 6, 7, 8, 9, 10, 11, 12] as const;

export const HEDEFLER: { value: Hedef; title: string; description: string }[] = [
	{ value: 'okul', title: 'Okul sınavları', description: 'Yazılılara ve derslere destek' },
	{ value: 'lgs', title: 'LGS', description: '8. sınıf liselere geçiş sınavı' },
	{ value: 'yks', title: 'YKS', description: 'TYT ve AYT, üniversite sınavı' },
];

export function hedefTitle(hedef: Hedef | null | undefined) {
	return HEDEFLER.find((entry) => entry.value === hedef)?.title ?? null;
}

/** The goal most students of a grade have: preselected, the student can change it. */
export function suggestedHedef(sinif: number): Hedef {
	if (sinif === 8) return 'lgs';
	if (sinif >= 11) return 'yks';
	return 'okul';
}

/** After signing in: the page the student came from, else the welcome step while no grade is set. */
export function afterSignInPath(user: StudentProfile | null, returnTo?: string | null) {
	if (returnTo) return returnTo;
	return user?.sinif === null ? '/hosgeldin' : '/';
}
