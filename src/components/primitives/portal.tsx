import * as React from 'react';
import { Platform, type View } from 'react-native';

/**
 * In-house replacement for `@rn-primitives/portal`.
 *
 * `<Portal>` renders its children inside the matching `<PortalHost>` instead of
 * where it is declared (menus, dialogs, toasts above everything else).
 *
 * Compared with the package it replaces:
 * - no zustand dependency; a tiny external store read with useSyncExternalStore;
 * - each host subscribes to its own entries only, so updating one portal no
 *   longer re-renders every host in the app;
 * - portal content is keyed by name (the package rendered an unkeyed array,
 *   which triggers React key warnings and remounts on reorder);
 * - content is registered in a layout effect, so it appears in the same frame
 *   instead of one frame late;
 * - mount order is stable: re-rendering a portal does not move it to the top.
 */

export const DEFAULT_PORTAL_HOST = 'default';

type Entries = ReadonlyMap<string, React.ReactNode>;

const EMPTY: Entries = new Map();
const hosts = new Map<string, Entries>();
const listeners = new Map<string, Set<() => void>>();

function emit(hostName: string) {
	for (const listener of listeners.get(hostName) ?? []) listener();
}

function setEntry(hostName: string, name: string, node: React.ReactNode) {
	const current = hosts.get(hostName) ?? EMPTY;
	if (current.get(name) === node) return;
	// Copy-on-write keeps snapshots immutable; Map.set keeps the original slot
	// for an existing name, so updates never reorder portals.
	const next = new Map(current);
	next.set(name, node);
	hosts.set(hostName, next);
	emit(hostName);
}

function deleteEntry(hostName: string, name: string) {
	const current = hosts.get(hostName);
	if (!current?.has(name)) return;
	const next = new Map(current);
	next.delete(name);
	hosts.set(hostName, next);
	emit(hostName);
}

function subscribe(hostName: string, listener: () => void) {
	let set = listeners.get(hostName);
	if (!set) {
		set = new Set();
		listeners.set(hostName, set);
	}
	set.add(listener);
	return () => {
		set.delete(listener);
		if (set.size === 0) listeners.delete(hostName);
	};
}

const useIsomorphicLayoutEffect =
	typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect;

export function PortalHost({ name = DEFAULT_PORTAL_HOST }: Readonly<{ name?: string }>) {
	const entries = React.useSyncExternalStore(
		React.useCallback((listener) => subscribe(name, listener), [name]),
		() => hosts.get(name) ?? EMPTY,
		() => EMPTY,
	);
	if (entries.size === 0) return null;
	return (
		<>
			{Array.from(entries, ([key, node]) => (
				<React.Fragment key={key}>{node}</React.Fragment>
			))}
		</>
	);
}

export function Portal({
	name,
	hostName = DEFAULT_PORTAL_HOST,
	children,
}: {
	/** Unique per host; two portals with the same name replace each other. */
	name: string;
	hostName?: string;
	children: React.ReactNode;
}) {
	useIsomorphicLayoutEffect(() => {
		setEntry(hostName, name, children);
	}, [hostName, name, children]);

	useIsomorphicLayoutEffect(() => () => deleteEntry(hostName, name), [hostName, name]);

	return null;
}

const ROOT = { flex: 1 } as const;

/**
 * For a PortalHost rendered inside a native Modal: measures how far the modal
 * root is from the top of the screen so popovers can offset their position.
 */
export function useModalPortalRoot() {
	const ref = React.useRef<React.ComponentRef<typeof View>>(null);
	const [sideOffset, setSideOffset] = React.useState(0);

	const onLayout = React.useCallback(() => {
		if (Platform.OS === 'web') return;
		ref.current?.measure((_x, _y, _width, _height, _pageX, pageY) => {
			setSideOffset(-pageY);
		});
	}, []);

	return { ref, sideOffset, onLayout, style: ROOT };
}
