import { useState } from 'react';
import { accountProblem } from '@/lib/account';

/** One settings form's request: busy while it runs, then what went wrong or what was saved. */
export function useSaving() {
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);
	const [done, setDone] = useState<string | null>(null);

	const clear = () => {
		setProblem(null);
		setDone(null);
	};
	return {
		busy,
		problem,
		done,
		clear,
		/** Something the form itself can see is wrong; nothing is sent. */
		refuse: (reason: string) => {
			setDone(null);
			setProblem(reason);
		},
		run: async (success: string | null, work: () => Promise<void>) => {
			setBusy(true);
			clear();
			try {
				await work();
				setDone(success);
			} catch (error) {
				setProblem(accountProblem(error));
			} finally {
				setBusy(false);
			}
		},
	};
}
