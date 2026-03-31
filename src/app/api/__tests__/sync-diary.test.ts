import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";

vi.mock("@/lib/db/auth", () => ({
	validateSyncRequest: vi.fn(),
	validatePublicRead: vi.fn(),
}));
vi.mock("@/lib/db/sync-helpers", () => ({
	pushDiaryItems: vi.fn(),
	pullDiaryItems: vi.fn(),
	pullDiaryIds: vi.fn(),
	countDiaryItems: vi.fn(),
	getDistinctTvShowIds: vi.fn(),
}));
vi.mock("@/lib/db/client", () => ({ db: { update: vi.fn() } }));
vi.mock("@/lib/db/schema", () => ({ diaryEntries: { id: "id" } }));
vi.mock("drizzle-orm", () => ({ inArray: vi.fn() }));
vi.mock("@/lib/trakt", () => ({
	pushToTraktHistory: vi.fn(),
	pushToTraktRatings: vi.fn(),
}));
vi.mock("@/lib/utils", () => ({
	parseSlug: vi.fn((s: string) => {
		const [type, id] = s.split("-");
		return { type, tmdbId: Number(id) };
	}),
}));
// Mock next/server's after() to just run inline
vi.mock("next/server", async (importOriginal) => {
	const mod = (await importOriginal()) as Record<string, unknown>;
	return { ...mod, after: vi.fn((fn: () => void) => fn()) };
});

import { validateSyncRequest, validatePublicRead } from "@/lib/db/auth";
import { pushDiaryItems, pullDiaryItems, pullDiaryIds, countDiaryItems } from "@/lib/db/sync-helpers";
import { GET, POST } from "@/app/api/sync/diary/route";

function makePostRequest(body: unknown, token = "valid-token"): NextRequest {
	return new NextRequest("http://localhost:3000/api/sync/diary", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${token}`,
		},
		body: JSON.stringify(body),
	});
}

function makeGetRequest(params?: Record<string, string>, token?: string): NextRequest {
	const url = new URL("http://localhost:3000/api/sync/diary");
	if (params) {
		for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
	}
	const headers: Record<string, string> = {};
	if (token) headers.Authorization = `Bearer ${token}`;
	return new NextRequest(url, { method: "GET", headers });
}

beforeEach(() => {
	vi.clearAllMocks();
});

describe("POST /api/sync/diary", () => {
	it("returns 401 without valid auth", async () => {
		(validateSyncRequest as Mock).mockResolvedValue(null);

		const res = await POST(makePostRequest({ items: [] }));
		expect(res.status).toBe(401);
	});

	it("returns 400 for invalid JSON body", async () => {
		(validateSyncRequest as Mock).mockResolvedValue({ userId: 1, accessToken: "tok" });

		const req = new NextRequest("http://localhost:3000/api/sync/diary", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: "Bearer tok",
			},
			body: "not json{{{",
		});

		const res = await POST(req);
		expect(res.status).toBe(400);
		const body = await res.json();
		expect(body.error).toBe("Invalid JSON");
	});

	it("returns 400 when items is not an array", async () => {
		(validateSyncRequest as Mock).mockResolvedValue({ userId: 1, accessToken: "tok" });

		const res = await POST(makePostRequest({ items: "not-array" }));
		expect(res.status).toBe(400);
		const body = await res.json();
		expect(body.error).toBe("Missing items array");
	});

	it("pushes items with userId and returns total", async () => {
		(validateSyncRequest as Mock).mockResolvedValue({ userId: 42, accessToken: "tok" });
		(pushDiaryItems as Mock).mockResolvedValue({ total: 2 });

		const items = [
			{ id: "a", titleId: "movie-550", title: "Fight Club", mediaType: "movie", watchedAt: "2025-01-01T00:00:00.000Z", rating: "", notes: "", updatedAt: 1, deletedAt: null, source: "trakt" },
			{ id: "b", titleId: "tv-1396", title: "Breaking Bad", mediaType: "tv", watchedAt: "2025-02-01T00:00:00.000Z", rating: "", notes: "", updatedAt: 2, deletedAt: null, source: "trakt" },
		];

		const res = await POST(makePostRequest({ items }));
		const body = await res.json();

		expect(body.total).toBe(2);
		expect(pushDiaryItems).toHaveBeenCalledWith(
			expect.arrayContaining([expect.objectContaining({ userId: 42 })]),
		);
	});
});

describe("GET /api/sync/diary", () => {
	it("returns 401 without valid auth", async () => {
		(validatePublicRead as Mock).mockResolvedValue(null);

		const res = await GET(makeGetRequest());
		expect(res.status).toBe(401);
	});

	it("returns count when count=true", async () => {
		(validatePublicRead as Mock).mockResolvedValue({ userId: 1, accessToken: "tok" });
		(countDiaryItems as Mock).mockResolvedValue(42);

		const res = await GET(makeGetRequest({ count: "true" }, "tok"));
		const body = await res.json();

		expect(body.count).toBe(42);
	});

	it("returns lightweight IDs when fields=ids", async () => {
		(validatePublicRead as Mock).mockResolvedValue({ userId: 1, accessToken: "tok" });
		(pullDiaryIds as Mock).mockResolvedValue([
			{ id: "a", titleId: "movie-550", mediaType: "movie" },
		]);

		const res = await GET(makeGetRequest({ fields: "ids" }, "tok"));
		const body = await res.json();

		expect(body.items).toHaveLength(1);
		expect(body.items[0].titleId).toBe("movie-550");
	});

	it("returns full items with since filter", async () => {
		(validatePublicRead as Mock).mockResolvedValue({ userId: 1, accessToken: "tok" });
		(pullDiaryItems as Mock).mockResolvedValue([
			{ id: "a", titleId: "movie-550", title: "Fight Club" },
		]);

		const res = await GET(makeGetRequest({ since: "1000" }, "tok"));
		const body = await res.json();

		expect(body.items).toHaveLength(1);
		expect(pullDiaryItems).toHaveBeenCalledWith(1, 1000);
	});

	it("includes newToken when auth refreshed", async () => {
		(validatePublicRead as Mock).mockResolvedValue({
			userId: 1,
			accessToken: "tok",
			newToken: "refreshed-tok",
		});
		(pullDiaryItems as Mock).mockResolvedValue([]);

		const res = await GET(makeGetRequest({ since: "0" }, "tok"));
		const body = await res.json();

		expect(body.newToken).toBe("refreshed-tok");
	});
});
