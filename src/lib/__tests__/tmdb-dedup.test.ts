import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";

// Mock concurrency limiter to pass through
vi.mock("@/lib/api-concurrency", () => ({
	withConcurrencyLimit: vi.fn((_provider: string, fn: () => Promise<unknown>) => fn()),
}));
vi.mock("@/lib/config", () => ({
	CACHE_TMDB_DEFAULT: 3600,
	CACHE_TMDB_LONG: 86400,
	TMDB_LANGUAGE: "en-US",
	TMDB_TIMEOUT_MS: 10000,
}));

vi.stubEnv("TMDB_API_KEY", "test-key");

const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

// Must reset modules between tests to clear the inflight Map
let fetchTmdb: typeof import("@/lib/tmdb").fetchTmdb;

beforeEach(async () => {
	vi.clearAllMocks();
	vi.resetModules();

	// Re-mock after resetModules
	vi.doMock("@/lib/api-concurrency", () => ({
		withConcurrencyLimit: vi.fn((_p: string, fn: () => Promise<unknown>) => fn()),
	}));
	vi.doMock("@/lib/config", () => ({
		CACHE_TMDB_DEFAULT: 3600,
		CACHE_TMDB_LONG: 86400,
		TMDB_LANGUAGE: "en-US",
		TMDB_TIMEOUT_MS: 10000,
	}));

	const mod = await import("@/lib/tmdb");
	fetchTmdb = mod.fetchTmdb;
});

describe("fetchTmdb deduplication", () => {
	it("makes a single fetch for a request", async () => {
		mockFetch.mockResolvedValue({
			ok: true,
			json: () => Promise.resolve({ id: 550, title: "Fight Club" }),
		});

		const result = await fetchTmdb("/movie/550");
		expect(result).toEqual({ id: 550, title: "Fight Club" });
		expect(mockFetch).toHaveBeenCalledTimes(1);
	});

	it("deduplicates concurrent requests to the same URL", async () => {
		let resolveCount = 0;
		mockFetch.mockImplementation(
			() =>
				new Promise((resolve) => {
					setTimeout(() => {
						resolveCount++;
						resolve({
							ok: true,
							json: () => Promise.resolve({ id: 550, callCount: resolveCount }),
						});
					}, 20);
				}),
		);

		// Fire two concurrent requests to the same path
		const [result1, result2] = await Promise.all([
			fetchTmdb("/movie/550"),
			fetchTmdb("/movie/550"),
		]);

		// Both should get the same result
		expect(result1).toEqual(result2);
		// Only one fetch should have been made
		expect(mockFetch).toHaveBeenCalledTimes(1);
	});

	it("does NOT deduplicate requests to different URLs", async () => {
		mockFetch.mockResolvedValue({
			ok: true,
			json: () => Promise.resolve({ id: 1 }),
		});

		await Promise.all([fetchTmdb("/movie/550"), fetchTmdb("/movie/551")]);

		expect(mockFetch).toHaveBeenCalledTimes(2);
	});

	it("cleans up inflight entry after resolution", async () => {
		mockFetch.mockResolvedValue({
			ok: true,
			json: () => Promise.resolve({ id: 550 }),
		});

		await fetchTmdb("/movie/550");

		// Second call after first resolves should make a new fetch
		await fetchTmdb("/movie/550");

		expect(mockFetch).toHaveBeenCalledTimes(2);
	});

	it("cleans up inflight entry after rejection", async () => {
		mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });
		mockFetch.mockResolvedValueOnce({
			ok: true,
			json: () => Promise.resolve({ id: 550 }),
		});

		// First call fails
		await expect(fetchTmdb("/movie/550")).rejects.toThrow("TMDB error 500");
		// Wait for .finally() cleanup
		await new Promise((r) => setTimeout(r, 0));

		// Second call should retry (not return cached rejection)
		const result = await fetchTmdb("/movie/550");
		expect(result).toEqual({ id: 550 });
		expect(mockFetch).toHaveBeenCalledTimes(2);
	});

	it("fans out errors to all concurrent callers", async () => {
		mockFetch.mockResolvedValue({ ok: false, status: 429 });

		// Both calls share the same promise — catch both to avoid unhandled rejection
		const p1 = fetchTmdb("/movie/550");
		const p2 = fetchTmdb("/movie/550");

		// Attach .catch to prevent unhandled rejection warnings
		p1.catch(() => {});
		p2.catch(() => {});

		const results = await Promise.allSettled([p1, p2]);

		// Both should reject
		expect(results[0].status).toBe("rejected");
		expect(results[1].status).toBe("rejected");
		// But only one fetch was made
		expect(mockFetch).toHaveBeenCalledTimes(1);
	});

	it("includes api_key and language in URL", async () => {
		mockFetch.mockResolvedValue({
			ok: true,
			json: () => Promise.resolve({}),
		});

		await fetchTmdb("/movie/550", { region: "US" });

		const calledUrl = mockFetch.mock.calls[0][0] as string;
		expect(calledUrl).toContain("api_key=test-key");
		expect(calledUrl).toContain("language=en-US");
		expect(calledUrl).toContain("region=US");
	});
});
