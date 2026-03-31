import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";

// Mock all external dependencies BEFORE imports
vi.mock("@/lib/config", () => ({
	RD_AVAILABLE_TTL_MS: 7 * 24 * 60 * 60 * 1000,
	RD_UNAVAILABLE_TTL_MS: 4 * 60 * 60 * 1000,
	TORRENTIO_BASE_URL: "https://torrentio.strem.fun",
	CACHE_TMDB_DEFAULT: 3600,
	CACHE_TMDB_LONG: 86400,
	TMDB_LANGUAGE: "en-US",
	TMDB_TIMEOUT_MS: 10000,
}));
vi.mock("@/lib/api-concurrency", () => ({
	withConcurrencyLimit: vi.fn((_provider: string, fn: () => Promise<unknown>) => fn()),
}));
vi.mock("drizzle-orm", () => ({
	inArray: vi.fn(),
}));
vi.mock("@/lib/db/client", () => ({
	db: {
		select: vi.fn(),
		insert: vi.fn(),
	},
}));
vi.mock("@/lib/db/schema", () => ({
	enrichmentCache: {
		titleId: "titleId",
		imdbId: "imdbId",
		rdAvailable: "rdAvailable",
		rdCheckedAt: "rdCheckedAt",
	},
}));
vi.mock("@/lib/tmdb", () => ({
	fetchTmdb: vi.fn(),
}));

// Mock global fetch for Torrentio calls
const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

// Mock env
vi.stubEnv("REAL_DEBRID_API_KEY", "test-rd-key");

import { POST } from "@/app/api/rd/check/route";
import { db } from "@/lib/db/client";
import { fetchTmdb } from "@/lib/tmdb";
import { NextRequest } from "next/server";

function makeRequest(body: Record<string, unknown>): NextRequest {
	return new NextRequest("http://localhost:3000/api/rd/check", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
}

function mockEmptyCache() {
	(db.select as Mock).mockReturnValue({
		from: vi.fn().mockReturnValue({
			where: vi.fn().mockResolvedValue([]),
		}),
	});
	// Must return a real resolved promise so await doesn't hang
	(db.insert as Mock).mockReturnValue({
		values: vi.fn().mockReturnValue({
			onConflictDoUpdate: vi.fn().mockResolvedValue(undefined),
		}),
	});
}

function torrentioResponse(streams: { name?: string; title?: string }[]) {
	return {
		ok: true,
		json: () => Promise.resolve({ streams }),
	};
}

beforeEach(() => {
	vi.clearAllMocks();
	mockEmptyCache();
});

describe("POST /api/rd/check", () => {
	it("returns empty results for empty titles", async () => {
		const res = await POST(makeRequest({ titles: [] }));
		const body = await res.json();
		expect(body.results).toEqual([]);
	});

	it("rejects streams that fail title matching", async () => {
		(fetchTmdb as Mock).mockResolvedValue({ imdb_id: "tt1234567" });
		mockFetch.mockResolvedValue(
			torrentioResponse([
				{
					name: "[RD+] Torrentio\n1080p",
					title: "Antes.Del.Fin.Del.Mundo.2025.1080P-Dual-Lat",
				},
			]),
		);

		const res = await POST(
			makeRequest({
				titles: [{ titleId: "movie-550", type: "movie", tmdbId: 550, title: "Fight Club" }],
			}),
		);
		const body = await res.json();

		const result = body.results.find((r: { titleId: string }) => r.titleId === "movie-550");
		expect(result?.available).toBe(false);
	});

	it("accepts streams that match the title", async () => {
		(fetchTmdb as Mock).mockResolvedValue({ imdb_id: "tt0137523" });
		mockFetch.mockResolvedValue(
			torrentioResponse([
				{ name: "[RD+] Torrentio\n1080p", title: "Fight.Club.1999.1080p.BluRay.x264" },
				{ name: "[RD+] Torrentio\n720p", title: "Fight.Club.1999.720p.WEB-DL.x264" },
			]),
		);

		const res = await POST(
			makeRequest({
				titles: [{ titleId: "movie-550", type: "movie", tmdbId: 550, title: "Fight Club" }],
			}),
		);
		const body = await res.json();

		const result = body.results.find((r: { titleId: string }) => r.titleId === "movie-550");
		expect(result?.available).toBe(true);
	});

	it("rejects cam/telesync streams even with title match", async () => {
		(fetchTmdb as Mock).mockResolvedValue({ imdb_id: "tt1234567" });
		mockFetch.mockResolvedValue(
			torrentioResponse([
				{ name: "[RD+] Torrentio\nCAM", title: "Fight.Club.1999.1080p.CAMRip" },
				{ name: "[RD+] Torrentio\nTeleSync", title: "Fight.Club.1999.1080p.TELESYNC" },
			]),
		);

		const res = await POST(
			makeRequest({
				titles: [{ titleId: "movie-550", type: "movie", tmdbId: 550, title: "Fight Club" }],
			}),
		);
		const body = await res.json();

		const result = body.results.find((r: { titleId: string }) => r.titleId === "movie-550");
		expect(result?.available).toBe(false);
	});

	it("requires minimum 2 qualifying streams", async () => {
		(fetchTmdb as Mock).mockResolvedValue({ imdb_id: "tt0137523" });
		mockFetch.mockResolvedValue(
			torrentioResponse([
				{ name: "[RD+] Torrentio\n1080p", title: "Fight.Club.1999.1080p.BluRay.x264" },
			]),
		);

		const res = await POST(
			makeRequest({
				titles: [{ titleId: "movie-550", type: "movie", tmdbId: 550, title: "Fight Club" }],
			}),
		);
		const body = await res.json();

		const result = body.results.find((r: { titleId: string }) => r.titleId === "movie-550");
		expect(result?.available).toBe(false);
	});

	it("works without title (falls back to quality-only)", async () => {
		(fetchTmdb as Mock).mockResolvedValue({ imdb_id: "tt0137523" });
		mockFetch.mockResolvedValue(
			torrentioResponse([
				{ name: "[RD+] Torrentio\n1080p", title: "Some.Movie.1080p.BluRay.x264" },
				{ name: "[RD+] Torrentio\n720p", title: "Some.Movie.720p.WEB-DL" },
			]),
		);

		const res = await POST(
			makeRequest({
				titles: [{ titleId: "movie-550", type: "movie", tmdbId: 550 }],
			}),
		);
		const body = await res.json();

		const result = body.results.find((r: { titleId: string }) => r.titleId === "movie-550");
		expect(result?.available).toBe(true);
	});
});
