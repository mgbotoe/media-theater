import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";

vi.mock("@/lib/tmdb", () => ({
	fetchTmdb: vi.fn(),
}));

import { GET } from "@/app/api/poster/route";
import { fetchTmdb } from "@/lib/tmdb";

function makeRequest(params: Record<string, string> = {}): NextRequest {
	const url = new URL("http://localhost:3000/api/poster");
	for (const [key, val] of Object.entries(params)) {
		url.searchParams.set(key, val);
	}
	return new NextRequest(url);
}

beforeEach(() => {
	vi.clearAllMocks();
});

describe("GET /api/poster", () => {
	it("returns 400 for missing type", async () => {
		const res = await GET(makeRequest({ id: "550" }) as never);
		expect(res.status).toBe(400);
	});

	it("returns 400 for invalid type", async () => {
		const res = await GET(makeRequest({ type: "person", id: "550" }) as never);
		expect(res.status).toBe(400);
	});

	it("returns 400 for missing id", async () => {
		const res = await GET(makeRequest({ type: "movie" }) as never);
		expect(res.status).toBe(400);
	});

	it("returns poster path for valid movie", async () => {
		(fetchTmdb as Mock).mockResolvedValue({
			poster_path: "/poster.jpg",
			title: "Fight Club",
		});

		const res = await GET(makeRequest({ type: "movie", id: "550" }) as never);
		const body = await res.json();

		expect(res.status).toBe(200);
		expect(body.posterPath).toBe("/poster.jpg");
		expect(body.name).toBe("Fight Club");
	});

	it("returns poster path for valid TV show", async () => {
		(fetchTmdb as Mock).mockResolvedValue({
			poster_path: "/bb.jpg",
			name: "Breaking Bad",
		});

		const res = await GET(makeRequest({ type: "tv", id: "1396" }) as never);
		const body = await res.json();

		expect(body.posterPath).toBe("/bb.jpg");
		expect(body.name).toBe("Breaking Bad");
	});

	it("returns null poster on TMDB error", async () => {
		(fetchTmdb as Mock).mockRejectedValue(new Error("TMDB down"));

		const res = await GET(makeRequest({ type: "movie", id: "999" }) as never);
		const body = await res.json();

		expect(body.posterPath).toBeNull();
	});

	it("sets long cache headers on success", async () => {
		(fetchTmdb as Mock).mockResolvedValue({ poster_path: "/p.jpg", title: "X" });

		const res = await GET(makeRequest({ type: "movie", id: "1" }) as never);
		expect(res.headers.get("Cache-Control")).toContain("s-maxage=86400");
	});
});
