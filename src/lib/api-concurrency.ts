type Provider = "tmdb" | "mdblist" | "torrentio";

const MAX_CONCURRENT: Record<Provider, number> = {
	tmdb: 8,
	mdblist: 3,
	torrentio: 4,
};

const active: Record<Provider, number> = { tmdb: 0, mdblist: 0, torrentio: 0 };
const queues: Record<Provider, Array<() => void>> = { tmdb: [], mdblist: [], torrentio: [] };

function release(provider: Provider): void {
	active[provider]--;
	const next = queues[provider].shift();
	if (next) {
		active[provider]++;
		next();
	}
}

function acquire(provider: Provider): Promise<void> {
	if (active[provider] < MAX_CONCURRENT[provider]) {
		active[provider]++;
		return Promise.resolve();
	}
	return new Promise<void>((resolve) => {
		queues[provider].push(resolve);
	});
}

/**
 * Limits concurrent requests per provider within a single serverless invocation.
 * The callback should create its own AbortSignal INSIDE (not before queuing)
 * so timeout starts from when the slot is acquired, not when it enters the queue.
 */
export async function withConcurrencyLimit<T>(
	provider: Provider,
	fn: () => Promise<T>,
): Promise<T> {
	await acquire(provider);
	try {
		return await fn();
	} finally {
		release(provider);
	}
}
