/**
 * In-memory cache for public (unauthenticated) GET requests.
 *
 * - Concurrent callers for the same key share one in-flight request.
 * - Successful results are reused for `ttlMs`, so switching tabs or going back
 *   to a screen renders instantly instead of refetching.
 * - Failures are never cached, so "Tekrar Dene" always hits the network.
 *
 * Cached values are shared between callers: treat them as read-only.
 */

const DEFAULT_TTL_MS = 5 * 60 * 1000;
const MAX_ENTRIES = 150;

type Entry = { promise: Promise<unknown>; expiresAt: number };

const cache = new Map<string, Entry>();

export function cachedRequest<T>(
	key: string,
	loader: () => Promise<T>,
	ttlMs = DEFAULT_TTL_MS,
): Promise<T> {
	const now = Date.now();
	const hit = cache.get(key);
	if (hit && hit.expiresAt > now) return hit.promise as Promise<T>;

	const promise = loader();
	// While in flight the entry never expires; the TTL starts once it resolves.
	const entry: Entry = { promise, expiresAt: Number.POSITIVE_INFINITY };
	cache.delete(key);
	cache.set(key, entry);
	if (cache.size > MAX_ENTRIES) {
		const oldest = cache.keys().next().value;
		if (oldest !== undefined) cache.delete(oldest);
	}

	promise.then(
		() => {
			if (cache.get(key) === entry) entry.expiresAt = Date.now() + ttlMs;
		},
		() => {
			if (cache.get(key) === entry) cache.delete(key);
		},
	);
	return promise;
}

/** Drops cached entries whose key starts with `prefix` (all entries when omitted). */
export function invalidateRequestCache(prefix?: string) {
	if (!prefix) {
		cache.clear();
		return;
	}
	for (const key of cache.keys()) {
		if (key.startsWith(prefix)) cache.delete(key);
	}
}
