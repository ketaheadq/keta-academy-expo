import { useEffect, useRef, useState } from 'react';
import { describeError } from '@/lib/error-messages';

type AsyncState<T> = {
	data: T | null;
	loading: boolean;
	error: string | null;
	reload: () => void;
};

/**
 * Small data-loading helper: runs `loader` on mount and whenever a caller-supplied dependency
 * changes, ignoring results that arrive after unmount. While a new request runs, `data` keeps
 * the last successful result.
 */
export function useAsync<T>(loader: () => Promise<T>, deps: unknown[] = []): AsyncState<T> {
	const [nonce, setNonce] = useState(0);
	// Callers pass a fresh array literal each render, so serialise it to a stable key.
	const requestKey = `${JSON.stringify(deps)}#${nonce}`;
	const [data, setData] = useState<T | null>(null);
	// Which request finished last, and how. `loading` is derived from it, so starting a request
	// needs no state update of its own.
	const [settled, setSettled] = useState<{ key: string; error: string | null } | null>(null);
	const loaderRef = useRef(loader);
	// Keep the latest loader without writing a ref during render; this effect is declared
	// before the loading effect, so it has run by the time that one reads the ref.
	useEffect(() => {
		loaderRef.current = loader;
	});

	useEffect(() => {
		let active = true;
		loaderRef
			.current()
			.then((result) => {
				if (!active) return;
				setData(result);
				setSettled({ key: requestKey, error: null });
			})
			.catch((cause) => {
				console.error('useAsync loader failed:', cause);
				if (active) setSettled({ key: requestKey, error: describeError(cause) });
			});
		return () => {
			active = false;
		};
	}, [requestKey]);

	const loading = settled?.key !== requestKey;
	return {
		data,
		loading,
		error: loading ? null : (settled?.error ?? null),
		reload: () => setNonce((n) => n + 1),
	};
}
