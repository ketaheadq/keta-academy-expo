import { useEffect } from 'react';
import { create } from 'zustand';
import { getPuan, type PuanOzeti } from '@/lib/puan';
import { useAuthStore } from '@/stores/auth-store';

type PuanState = {
	/** The session the summary belongs to, so a second member never sees the first one's. */
	jwt: string | null;
	ozet: PuanOzeti | null;
	hata: boolean;
};

const usePuanStore = create<PuanState>()(() => ({ jwt: null, ozet: null, hata: false }));

async function load(jwt: string) {
	try {
		const ozet = await getPuan(jwt);
		if (usePuanStore.getState().jwt === jwt) usePuanStore.setState({ ozet, hata: false });
	} catch {
		if (usePuanStore.getState().jwt === jwt) usePuanStore.setState({ hata: true });
	}
}

/** Reads the summary again, after something may have earned points. */
export function refreshPuan() {
	const jwt = useAuthStore.getState().jwt;
	if (!jwt) return;
	usePuanStore.setState((state) => (state.jwt === jwt ? {} : { jwt, ozet: null, hata: false }));
	void load(jwt);
}

/** The signed-in member's points, loaded once per session and shared by every place that shows them. */
export function usePuan() {
	const jwt = useAuthStore((state) => state.jwt);
	const state = usePuanStore();
	useEffect(() => {
		if (jwt && usePuanStore.getState().jwt !== jwt) refreshPuan();
	}, [jwt]);
	const mine = jwt !== null && state.jwt === jwt;
	return { ozet: mine ? state.ozet : null, hata: mine && state.hata };
}
