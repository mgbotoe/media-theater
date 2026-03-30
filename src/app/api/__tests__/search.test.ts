import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import type { TmdbMovieListItem, TmdbMultiSearchResult, TmdbTvListItem } from "@/types/tmdb";

// Mock external deps
vi.mock("@/lib/tmdb-discover", () => ({
	searchMulti: vi.fn(),
	discoverMovies: vi.fn(),
	discoverTv: vi.fn(),
}));

import { GET } from "@/app/api/search/route";
import { discoverMovies, discoverTv, searchMulti } from "@/lib/tmdb-discover";

function makeRequest(params: Record<string, string> = {}): NextRequest {
	const url = new URL("http://localhost:3000/api/search");
	for (const [key, val] of Object.entries(params)) {
		url.searchParams.set(key, val);
	}
	return new NextRequest(url);
}

const mockMovie: TmdbMovieListItem = {
	id: 550,
	title: "Fight Club",
	poster_path: "/poster.jpg",
	backdrop_path: "/bg.jpg",
	release_date: "1999-10-15",
	vote_average: 8.4,
	genre_ids: [18],
	overview: "An insomniac...",
	adult: false,
	original_language: "en",
	original_title: "Fight Club",
	popularity: 50,
	video: false,
	vote_count: 1000,
};

const mockTv: TmdbTvListItem = {
	id: 1396,
	name: "Breaking Bad",
	poster_path: "/bb.jpg",
	backdrop_path: "/bb-bg.jpg",
	first_air_date: "2008-01-20",
	vote_average: 8.9,
	genre_ids: [18],
	overview: "A chemistry teacher...",
	adult: false,
	original_language: "en",
	original_name: "Breaking Bad",
	origin_country: ["US"],
	popularity: 80,
	vote_count: 2000,
};

beforeEach(() => {
	vi.clearAllMocks();
});

describe("GET /api/search", () => {
	it("searches TMDB when query is provided", async () => {
		const searchResult: TmdbMultiSearchResult = {
			...mockMovie,
			media_type: "movie",
		};
		(searchMulti as Mock).mockResolvedValue({
			results: [searchResult],
			total_pages: 1,
			total_results: 1,
		});

		const res = await GET(makeRequest({ q: "fight club" }) as never);
		const body = await res.json();

		expect(searchMulti).toHaveBeenCalledWith("fight club", 1);
		expect(body.cards).toHaveLength(1);
		expect(body.cards[0].id).toBe("movie-550");
		expect(body.totalResults).toBe(1);
	});

	it("filters by type=movie in search results", async () => {
		const movieResult: TmdbMultiSearchResult = { ...mockMovie, media_type: "movie" };
		const tvResult: TmdbMultiSearchResult = {
			...mockTv,
			media_type: "tv",
		};
		(searchMulti as Mock).mockResolvedValue({
			results: [movieResult, tvResult],
			total_pages: 1,
			total_results: 2,
		});

		const res = await GET(makeRequest({ q: "test", type: "movie" }) as never);
		const body = await res.json();

		expect(body.cards).toHaveLength(1);
		expect(body.cards[0].mediaType).toBe("movie");
	});

	it("filters out person results from search", async () => {
		const personResult: TmdbMultiSearchResult = {
			id: 287,
			media_type: "person",
			name: "Brad Pitt",
			adult: false,
			original_language: "en",
			popularity: 50,
			vote_count: 0,
			original_name: "Brad Pitt",
			origin_country: [],
			poster_path: null,
			backdrop_path: null,
			first_air_date: "",
			vote_average: 0,
			genre_ids: [],
			overview: "",
		};
		(searchMulti as Mock).mockResolvedValue({
			results: [personResult],
			total_pages: 1,
			total_results: 1,
		});

		const res = await GET(makeRequest({ q: "brad pitt" }) as never);
		const body = await res.json();

		expect(body.cards).toHaveLength(0);
	});

	it("uses discover for browse mode (no query)", async () => {
		(discoverMovies as Mock).mockResolvedValue({
			results: [mockMovie],
			total_pages: 5,
			total_results: 100,
		});

		const res = await GET(makeRequest({ type: "movie", genre: "18" }) as never);
		const body = await res.json();

		expect(discoverMovies).toHaveBeenCalled();
		expect(searchMulti).not.toHaveBeenCalled();
		expect(body.cards).toHaveLength(1);
		expect(body.totalPages).toBe(5);
	});

	it("uses discover TV for type=tv browse", async () => {
		(discoverTv as Mock).mockResolvedValue({
			results: [mockTv],
			total_pages: 3,
			total_results: 50,
		});

		const res = await GET(makeRequest({ type: "tv" }) as never);
		const body = await res.json();

		expect(discoverTv).toHaveBeenCalled();
		expect(body.cards[0].mediaType).toBe("tv");
	});

	it("combines movie + TV for type=all browse", async () => {
		(discoverMovies as Mock).mockResolvedValue({
			results: [mockMovie],
			total_pages: 2,
			total_results: 30,
		});
		(discoverTv as Mock).mockResolvedValue({
			results: [mockTv],
			total_pages: 3,
			total_results: 50,
		});

		const res = await GET(makeRequest({}) as never);
		const body = await res.json();

		expect(discoverMovies).toHaveBeenCalled();
		expect(discoverTv).toHaveBeenCalled();
		expect(body.cards).toHaveLength(2);
		expect(body.totalPages).toBe(3); // max of both
		expect(body.totalResults).toBe(80); // sum
	});

	it("returns empty results on error with 500", async () => {
		(discoverMovies as Mock).mockRejectedValue(new Error("TMDB down"));
		(discoverTv as Mock).mockRejectedValue(new Error("TMDB down"));

		const res = await GET(makeRequest({}) as never);
		const body = await res.json();

		expect(res.status).toBe(500);
		expect(body.cards).toEqual([]);
		expect(body.totalResults).toBe(0);
	});

	it("sets cache headers on success", async () => {
		(discoverMovies as Mock).mockResolvedValue({
			results: [],
			total_pages: 0,
			total_results: 0,
		});
		(discoverTv as Mock).mockResolvedValue({
			results: [],
			total_pages: 0,
			total_results: 0,
		});

		const res = await GET(makeRequest({}) as never);
		expect(res.headers.get("Cache-Control")).toContain("s-maxage=1800");
	});
});
