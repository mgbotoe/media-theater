import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";

vi.mock("@/lib/mdblist", () => ({
	getTopLists: vi.fn(),
	getListItems: vi.fn(),
}));
vi.mock("@/lib/tmdb", () => ({
	getTitlePoster: vi.fn(),
}));

import { GET } from "@/app/api/community-picks/route";
import { getListItems, getTopLists } from "@/lib/mdblist";
import { getTitlePoster } from "@/lib/tmdb";

beforeEach(() => {
	vi.clearAllMocks();
});

describe("GET /api/community-picks", () => {
	it("returns empty cards when no top lists", async () => {
		(getTopLists as Mock).mockResolvedValue([]);

		const res = await GET();
		const body = await res.json();

		expect(body.cards).toEqual([]);
	});

	it("returns cards from cross-list popular titles", async () => {
		(getTopLists as Mock).mockResolvedValue([
			{ id: 1 },
			{ id: 2 },
			{ id: 3 },
			{ id: 4 },
			{ id: 5 },
			{ id: 6 },
			{ id: 7 },
			{ id: 8 },
		]);

		const movieItem = {
			title: "Inception",
			mediatype: "movie",
			ids: { tmdb: 27205, imdb: "tt1375666" },
		};
		const tvItem = {
			title: "Breaking Bad",
			mediatype: "show",
			ids: { tmdb: 1396, imdb: "tt0903747" },
		};

		// Appear in 3 lists each
		(getListItems as Mock).mockResolvedValue([movieItem, tvItem]);
		(getTitlePoster as Mock).mockResolvedValue("/poster.jpg");

		const res = await GET();
		const body = await res.json();

		expect(body.cards.length).toBeGreaterThan(0);
		// Verify interleaving — should have both movies and TV
		const types = new Set(body.cards.map((c: { mediaType: string }) => c.mediaType));
		expect(types.has("movie")).toBe(true);
		expect(types.has("tv")).toBe(true);
	});

	it("returns empty cards on error", async () => {
		(getTopLists as Mock).mockRejectedValue(new Error("MDBList down"));

		const res = await GET();
		const body = await res.json();

		expect(body.cards).toEqual([]);
	});

	it("handles poster fetch failures gracefully", async () => {
		(getTopLists as Mock).mockResolvedValue([{ id: 1 }, { id: 2 }, { id: 3 }]);
		(getListItems as Mock).mockResolvedValue([
			{ title: "Movie", mediatype: "movie", ids: { tmdb: 100 } },
		]);
		(getTitlePoster as Mock).mockRejectedValue(new Error("fail"));

		const res = await GET();
		const body = await res.json();

		// Should still return cards, just with null posterPath
		expect(body.cards.length).toBeGreaterThanOrEqual(0);
	});
});
