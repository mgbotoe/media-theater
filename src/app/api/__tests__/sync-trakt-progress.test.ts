import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";

vi.mock("@/lib/db/auth", () => ({
	validateSyncRequest: vi.fn(),
	validatePublicRead: vi.fn(),
}));
vi.mock("@/lib/db/sync-helpers", () => ({
	pushTraktProgressItems: vi.fn(),
	pullAllTraktProgress: vi.fn(),
}));

import { validateSyncRequest, validatePublicRead } from "@/lib/db/auth";
import { pushTraktProgressItems, pullAllTraktProgress } from "@/lib/db/sync-helpers";
import { GET, POST } from "@/app/api/sync/trakt-progress/route";

function makePostRequest(body: unknown, token = "valid-token"): NextRequest {
	return new NextRequest("http://localhost:3000/api/sync/trakt-progress", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${token}`,
		},
		body: JSON.stringify(body),
	});
}

function makeGetRequest(token?: string): NextRequest {
	const headers: Record<string, string> = {};
	if (token) headers.Authorization = `Bearer ${token}`;
	return new NextRequest("http://localhost:3000/api/sync/trakt-progress", {
		method: "GET",
		headers,
	});
}

beforeEach(() => {
	vi.clearAllMocks();
});

describe("POST /api/sync/trakt-progress", () => {
	it("returns 401 without auth", async () => {
		(validateSyncRequest as Mock).mockResolvedValue(null);

		const res = await POST(makePostRequest({ items: [] }));
		expect(res.status).toBe(401);
	});

	it("returns 400 for invalid JSON", async () => {
		(validateSyncRequest as Mock).mockResolvedValue({ userId: 1, accessToken: "tok" });

		const req = new NextRequest("http://localhost:3000/api/sync/trakt-progress", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: "Bearer tok",
			},
			body: "{{invalid",
		});

		const res = await POST(req);
		expect(res.status).toBe(400);
	});

	it("returns 400 when items is not an array", async () => {
		(validateSyncRequest as Mock).mockResolvedValue({ userId: 1, accessToken: "tok" });

		const res = await POST(makePostRequest({ items: "not-array" }));
		expect(res.status).toBe(400);
		const body = await res.json();
		expect(body.error).toBe("Missing items array");
	});

	it("pushes items with userId", async () => {
		(validateSyncRequest as Mock).mockResolvedValue({ userId: 42, accessToken: "tok" });
		(pushTraktProgressItems as Mock).mockResolvedValue(undefined);

		const items = [
			{
				tmdbId: 1396,
				progressData: '{"completed":10}',
				remaining: 5,
				showMeta: '{"title":"Breaking Bad"}',
				cachedAt: 1000,
				updatedAt: 2000,
			},
		];

		const res = await POST(makePostRequest({ items }));
		const body = await res.json();

		expect(body.pushed).toBe(1);
		expect(pushTraktProgressItems).toHaveBeenCalledWith([
			expect.objectContaining({ userId: 42, tmdbId: 1396 }),
		]);
	});
});

describe("GET /api/sync/trakt-progress", () => {
	it("returns 401 without auth", async () => {
		(validatePublicRead as Mock).mockResolvedValue(null);

		const res = await GET(makeGetRequest());
		expect(res.status).toBe(401);
	});

	it("returns parsed progress items", async () => {
		(validatePublicRead as Mock).mockResolvedValue({ userId: 1, accessToken: "tok" });
		(pullAllTraktProgress as Mock).mockResolvedValue([
			{
				tmdbId: 1396,
				progressData: '{"completed":10,"aired":62}',
				remaining: 52,
				showMeta: '{"title":"Breaking Bad"}',
				cachedAt: 1000,
				updatedAt: 2000,
			},
		]);

		const res = await GET(makeGetRequest("tok"));
		const body = await res.json();

		expect(body.items).toHaveLength(1);
		expect(body.items[0].tmdbId).toBe(1396);
		expect(body.items[0].progress).toEqual({ completed: 10, aired: 62 });
		expect(body.items[0].show).toEqual({ title: "Breaking Bad" });
	});

	it("skips rows with corrupt JSON", async () => {
		(validatePublicRead as Mock).mockResolvedValue({ userId: 1, accessToken: "tok" });
		(pullAllTraktProgress as Mock).mockResolvedValue([
			{
				tmdbId: 1,
				progressData: "{{corrupt",
				remaining: 0,
				showMeta: null,
				cachedAt: 1000,
				updatedAt: 2000,
			},
			{
				tmdbId: 2,
				progressData: '{"ok":true}',
				remaining: 0,
				showMeta: null,
				cachedAt: 1000,
				updatedAt: 2000,
			},
		]);

		const res = await GET(makeGetRequest("tok"));
		const body = await res.json();

		// Only the valid row should be returned
		expect(body.items).toHaveLength(1);
		expect(body.items[0].tmdbId).toBe(2);
	});
});
