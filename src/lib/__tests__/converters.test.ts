import { describe, expect, it } from "vitest";
import {
	movieToCard,
	multiSearchToCard,
	personCreditToCard,
	personCrewToCard,
	tvToCard,
} from "@/lib/converters";
import type { TmdbCombinedCreditCast, TmdbCombinedCreditCrew } from "@/types/tmdb";

describe("movieToCard", () => {
	const movie = {
		id: 550,
		title: "Fight Club",
		poster_path: "/poster.jpg",
		backdrop_path: "/backdrop.jpg",
		release_date: "1999-10-15",
		vote_average: 8.4,
		genre_ids: [18, 53],
		overview: "An insomniac office worker...",
		adult: false,
		original_language: "en",
		original_title: "Fight Club",
		popularity: 50,
		video: false,
		vote_count: 1000,
	};

	it("converts movie to MediaCard", () => {
		const card = movieToCard(movie);
		expect(card.id).toBe("movie-550");
		expect(card.title).toBe("Fight Club");
		expect(card.posterPath).toBe("/poster.jpg");
		expect(card.backdropPath).toBe("/backdrop.jpg");
		expect(card.year).toBe(1999);
		expect(card.mediaType).toBe("movie");
		expect(card.genres).toEqual(["Drama", "Thriller"]);
		expect(card.overview).toBe("An insomniac office worker...");
	});

	it("normalizes score to 0-100 scale", () => {
		const card = movieToCard(movie);
		expect(card.score).toBe(84);
	});

	it("returns null score for 0 vote average", () => {
		const card = movieToCard({ ...movie, vote_average: 0 });
		expect(card.score).toBeNull();
	});
});

describe("tvToCard", () => {
	const show = {
		id: 1396,
		name: "Breaking Bad",
		poster_path: "/bb.jpg",
		backdrop_path: "/bb-bg.jpg",
		first_air_date: "2008-01-20",
		vote_average: 8.9,
		genre_ids: [18, 80],
		overview: "A chemistry teacher...",
		adult: false,
		original_language: "en",
		original_name: "Breaking Bad",
		origin_country: ["US"],
		popularity: 80,
		vote_count: 2000,
	};

	it("converts TV show to MediaCard", () => {
		const card = tvToCard(show);
		expect(card.id).toBe("tv-1396");
		expect(card.title).toBe("Breaking Bad");
		expect(card.year).toBe(2008);
		expect(card.mediaType).toBe("tv");
		expect(card.genres).toEqual(["Drama", "Crime"]);
	});
});

describe("multiSearchToCard", () => {
	it("converts movie search result", () => {
		const result = {
			id: 550,
			media_type: "movie" as const,
			title: "Fight Club",
			original_title: "Fight Club",
			poster_path: "/poster.jpg",
			release_date: "1999-10-15",
			vote_average: 8.4,
			genre_ids: [18],
			overview: "Test",
			adult: false,
			original_language: "en",
			popularity: 50,
			video: false,
			vote_count: 1000,
			backdrop_path: null,
		};
		const card = multiSearchToCard(result);
		expect(card).not.toBeNull();
		expect(card!.id).toBe("movie-550");
		expect(card!.mediaType).toBe("movie");
	});

	it("converts TV search result", () => {
		const result = {
			id: 1396,
			media_type: "tv" as const,
			name: "Breaking Bad",
			original_name: "Breaking Bad",
			poster_path: "/bb.jpg",
			first_air_date: "2008-01-20",
			vote_average: 8.9,
			genre_ids: [18],
			overview: "Test",
			adult: false,
			original_language: "en",
			popularity: 80,
			vote_count: 2000,
			origin_country: ["US"],
			backdrop_path: null,
		};
		const card = multiSearchToCard(result);
		expect(card).not.toBeNull();
		expect(card!.id).toBe("tv-1396");
		expect(card!.mediaType).toBe("tv");
	});

	it("returns null for person results", () => {
		const result = {
			id: 123,
			media_type: "person" as const,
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
		expect(multiSearchToCard(result)).toBeNull();
	});
});

describe("personCreditToCard", () => {
	it("converts cast credit for movie", () => {
		const credit: TmdbCombinedCreditCast = {
			id: 550,
			media_type: "movie",
			title: "Fight Club",
			poster_path: "/poster.jpg",
			release_date: "1999-10-15",
			vote_average: 8.4,
			genre_ids: [18],
			overview: "Test",
			character: "Tyler Durden",
			credit_id: "abc",
			order: 0,
			adult: false,
			original_language: "en",
			original_title: "Fight Club",
			popularity: 50,
			video: false,
			vote_count: 1000,
			backdrop_path: null,
		};

		const card = personCreditToCard(credit);
		expect(card.id).toBe("movie-550");
		expect(card.role).toBe("Tyler Durden");
		expect(card.creditType).toBe("cast");
	});

	it("converts cast credit for TV show", () => {
		const credit: TmdbCombinedCreditCast = {
			id: 1396,
			media_type: "tv",
			name: "Breaking Bad",
			poster_path: "/bb.jpg",
			first_air_date: "2008-01-20",
			vote_average: 8.9,
			genre_ids: [18],
			overview: "Test",
			character: "Walter White",
			credit_id: "def",
			order: 0,
			adult: false,
			original_language: "en",
			original_name: "Breaking Bad",
			origin_country: ["US"],
			popularity: 80,
			vote_count: 2000,
			backdrop_path: null,
		};

		const card = personCreditToCard(credit);
		expect(card.id).toBe("tv-1396");
		expect(card.title).toBe("Breaking Bad");
		expect(card.role).toBe("Walter White");
	});
});

describe("personCrewToCard", () => {
	it("converts crew credit", () => {
		const credit: TmdbCombinedCreditCrew = {
			id: 550,
			media_type: "movie",
			title: "Fight Club",
			poster_path: "/poster.jpg",
			release_date: "1999-10-15",
			vote_average: 8.4,
			genre_ids: [18],
			overview: "Test",
			job: "Director",
			department: "Directing",
			credit_id: "xyz",
			adult: false,
			original_language: "en",
			original_title: "Fight Club",
			popularity: 50,
			video: false,
			vote_count: 1000,
			backdrop_path: null,
		};

		const card = personCrewToCard(credit);
		expect(card.id).toBe("movie-550");
		expect(card.role).toBe("Director");
		expect(card.creditType).toBe("crew");
	});
});
