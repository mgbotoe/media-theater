import { describe, expect, it } from "vitest";
import {
	AI_RATE_LIMIT_PER_MINUTE,
	BATCH_SIZE_API_ENRICH,
	BATCH_SIZE_DB_SYNC,
	BATCH_SIZE_RD_CHECK,
	BATCH_SIZE_TRAKT_PUSH,
	CACHE_HOMEPAGE,
	CACHE_TMDB_DEFAULT,
	CACHE_TMDB_LONG,
	MAX_ENRICH_PER_REQUEST,
	RD_AVAILABLE_TTL_MS,
	RD_UNAVAILABLE_TTL_MS,
	TMDB_TIMEOUT_MS,
} from "@/lib/config";

describe("config constants", () => {
	it("has sensible cache TTLs", () => {
		expect(CACHE_HOMEPAGE).toBeGreaterThan(0);
		expect(CACHE_TMDB_DEFAULT).toBeGreaterThan(CACHE_HOMEPAGE);
		expect(CACHE_TMDB_LONG).toBeGreaterThan(CACHE_TMDB_DEFAULT);
	});

	it("RD positive cache is longer than negative", () => {
		expect(RD_AVAILABLE_TTL_MS).toBeGreaterThan(RD_UNAVAILABLE_TTL_MS);
	});

	it("batch sizes are positive", () => {
		expect(BATCH_SIZE_API_ENRICH).toBeGreaterThan(0);
		expect(BATCH_SIZE_DB_SYNC).toBeGreaterThan(0);
		expect(BATCH_SIZE_RD_CHECK).toBeGreaterThan(0);
		expect(BATCH_SIZE_TRAKT_PUSH).toBeGreaterThan(0);
	});

	it("rate limit and timeouts are reasonable", () => {
		expect(AI_RATE_LIMIT_PER_MINUTE).toBeGreaterThanOrEqual(1);
		expect(TMDB_TIMEOUT_MS).toBeGreaterThanOrEqual(5000);
		expect(MAX_ENRICH_PER_REQUEST).toBeGreaterThanOrEqual(50);
	});
});
