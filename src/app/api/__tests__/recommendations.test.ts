import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";

vi.mock("@/lib/tmdb", () => ({
	getMovieRecommendations: vi.fn(),
	getTvRecommendations: vi.fn(),
	getSimilarMovies: vi.fn(),
	getSimilarTv: vi.fn(),
}));

import { GET } from "@/app/api/recommendations/route";
import {
	getMovieRecommendations,
	getSimilarMovies,
	getSimilarTv,
	getTvRecommendations,
} from "@/lib/tmdb";

function makeRequest(params: Record<string, string> = {}): NextRequest {
	const url = new URL("http://localhost:3000/api/recommendations");
	for (const [key, val] of Object.entries(params)) {
		url.searchParams.set(key, val);
	}
	return new NextRequest(url);
}

const mockMovieItem = {
	id: 680,
	title: "Pulp Fiction",
	poster_path: "/pf.jpg",
	backdrop_path: "/pf-bg.jpg",
	release_date: "1994-09-10",
	vote_average: 8.5,
	genre_ids: [53, 80],
	overview: "Test",
	adult: false,
	original_language: "en",
	original_title: "Pulp Fiction",
	popularity: 40,
	video: false,
	vote_count: 800,
};

beforeEach(() => {
	vi.clearAllMocks();
});

describe("GET /api/recommendations", () => {
	it("returns empty cards when no slug provided", async () => {
		const res = await GET(makeRequest() as never);
		const body = await res.json();
		expect(body.cards).toEqual([]);
	});

	it("returns empty cards for invalid slug", async () => {
		const res = await GET(makeRequest({ slug: "invalid" }) as never);
		const body = await res.json();
		expect(body.cards).toEqual([]);
	});

	it("fetches movie recommendations + similar and merges", async () => {
		const recItem = { ...mockMovieItem, id: 680 };
		const simItem = { ...mockMovieItem, id: 681, title: "Reservoir Dogs" };
		const dupeItem = { ...mockMovieItem, id: 680 }; // same as rec

		(getMovieRecommendations as Mock).mockResolvedValue({ results: [recItem] });
		(getSimilarMovies as Mock).mockResolvedValue({ results: [simItem, dupeItem] });

		const res = await GET(makeRequest({ slug: "movie-550" }) as never);
		const body = await res.json();

		expect(getMovieRecommendations).toHaveBeenCalledWith(550);
		expect(getSimilarMovies).toHaveBeenCalledWith(550);
		expect(body.cards).toHaveLength(2); // deduped
	});

	it("fetches TV recommendations for tv slugs", async () => {
		(getTvRecommendations as Mock).mockResolvedValue({ results: [] });
		(getSimilarTv as Mock).mockResolvedValue({ results: [] });

		await GET(makeRequest({ slug: "tv-1396" }) as never);

		expect(getTvRecommendations).toHaveBeenCalledWith(1396);
		expect(getSimilarTv).toHaveBeenCalledWith(1396);
	});

	it("limits results to 30", async () => {
		const items = Array.from({ length: 25 }, (_, i) => ({
			...mockMovieItem,
			id: 1000 + i,
		}));
		(getMovieRecommendations as Mock).mockResolvedValue({ results: items });
		(getSimilarMovies as Mock).mockResolvedValue({
			results: Array.from({ length: 10 }, (_, i) => ({
				...mockMovieItem,
				id: 2000 + i,
			})),
		});

		const res = await GET(makeRequest({ slug: "movie-550" }) as never);
		const body = await res.json();

		expect(body.cards.length).toBeLessThanOrEqual(30);
	});

	it("returns empty cards on TMDB error", async () => {
		(getMovieRecommendations as Mock).mockRejectedValue(new Error("fail"));
		(getSimilarMovies as Mock).mockRejectedValue(new Error("fail"));

		const res = await GET(makeRequest({ slug: "movie-550" }) as never);
		const body = await res.json();

		expect(body.cards).toEqual([]);
	});
});
