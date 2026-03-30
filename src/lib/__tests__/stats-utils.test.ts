import { describe, expect, it } from "vitest";
import type { EnrichedDiaryEntry } from "@/app/api/stats/enrich/route";
import type { DiaryEntry } from "@/lib/hooks/use-diary";
import {
	aggregateActors,
	aggregateDirectors,
	aggregateGenres,
	calculateStreaks,
	computeDecadeBreakdown,
	computeMediaSplit,
	computeRatingDistribution,
	findHiddenGems,
	getTopGenres,
	groupEntriesByTime,
} from "@/lib/stats-utils";

function makeDiaryEntry(overrides: Partial<DiaryEntry> = {}): DiaryEntry {
	return {
		id: "test-1",
		titleId: "movie-550",
		title: "Fight Club",
		posterPath: "/poster.jpg",
		mediaType: "movie",
		year: 1999,
		watchedAt: "2024-03-15T20:00:00Z",
		rating: "",
		notes: "",
		source: "cinevault",
		createdAt: "2024-03-15T20:00:00Z",
		updatedAt: "2024-03-15T20:00:00Z",
		deletedAt: null,
		...overrides,
	};
}

function makeEnrichedEntry(overrides: Partial<EnrichedDiaryEntry> = {}): EnrichedDiaryEntry {
	return {
		titleId: "movie-550",
		title: "Fight Club",
		posterPath: "/poster.jpg",
		backdropPath: "/backdrop.jpg",
		year: 1999,
		mediaType: "movie",
		genres: ["Drama", "Thriller"],
		runtime: 139,
		cast: [
			{ name: "Brad Pitt", character: "Tyler Durden", profilePath: null, personId: 287, order: 0 },
		],
		directors: [{ name: "David Fincher", id: 7467, profilePath: null }],
		mdblistRatings: { imdb: 8.8 },
		countries: ["US"],
		...overrides,
	};
}

describe("calculateStreaks", () => {
	it("returns zero for empty entries", () => {
		expect(calculateStreaks([])).toEqual({ maxStreak: 0, currentStreak: 0 });
	});

	it("calculates a streak of consecutive days", () => {
		const entries = [
			makeDiaryEntry({ watchedAt: "2024-03-10T20:00:00Z" }),
			makeDiaryEntry({ watchedAt: "2024-03-11T20:00:00Z" }),
			makeDiaryEntry({ watchedAt: "2024-03-12T20:00:00Z" }),
		];
		const result = calculateStreaks(entries);
		expect(result.maxStreak).toBe(3);
	});

	it("handles gaps correctly", () => {
		const entries = [
			makeDiaryEntry({ watchedAt: "2024-03-10T20:00:00Z" }),
			makeDiaryEntry({ watchedAt: "2024-03-11T20:00:00Z" }),
			// gap
			makeDiaryEntry({ watchedAt: "2024-03-14T20:00:00Z" }),
			makeDiaryEntry({ watchedAt: "2024-03-15T20:00:00Z" }),
			makeDiaryEntry({ watchedAt: "2024-03-16T20:00:00Z" }),
		];
		const result = calculateStreaks(entries);
		expect(result.maxStreak).toBe(3);
	});

	it("deduplicates same-day entries", () => {
		const entries = [
			makeDiaryEntry({ watchedAt: "2024-03-10T14:00:00Z" }),
			makeDiaryEntry({ watchedAt: "2024-03-10T20:00:00Z" }),
			makeDiaryEntry({ watchedAt: "2024-03-11T20:00:00Z" }),
		];
		const result = calculateStreaks(entries);
		expect(result.maxStreak).toBe(2);
	});
});

describe("aggregateGenres", () => {
	it("counts genres across entries", () => {
		const data = [
			makeEnrichedEntry({ genres: ["Drama", "Thriller"] }),
			makeEnrichedEntry({ genres: ["Drama", "Comedy"] }),
		];
		const counts = aggregateGenres(data);
		expect(counts.get("Drama")).toBe(2);
		expect(counts.get("Thriller")).toBe(1);
		expect(counts.get("Comedy")).toBe(1);
	});

	it("returns empty map for no data", () => {
		expect(aggregateGenres([]).size).toBe(0);
	});
});

describe("aggregateActors", () => {
	it("counts actor appearances", () => {
		const data = [
			makeEnrichedEntry({
				cast: [
					{ name: "Brad Pitt", character: "A", profilePath: null, personId: 287, order: 0 },
					{ name: "Ed Norton", character: "B", profilePath: null, personId: 819, order: 1 },
				],
			}),
			makeEnrichedEntry({
				cast: [{ name: "Brad Pitt", character: "C", profilePath: null, personId: 287, order: 0 }],
			}),
		];
		const counts = aggregateActors(data);
		expect(counts.get("Brad Pitt")).toBe(2);
		expect(counts.get("Ed Norton")).toBe(1);
	});
});

describe("getTopGenres", () => {
	it("returns top N genres sorted by count", () => {
		const map = new Map<string, EnrichedDiaryEntry>();
		map.set("movie-1", makeEnrichedEntry({ titleId: "movie-1", genres: ["Drama", "Thriller"] }));
		map.set("movie-2", makeEnrichedEntry({ titleId: "movie-2", genres: ["Drama", "Comedy"] }));
		map.set("movie-3", makeEnrichedEntry({ titleId: "movie-3", genres: ["Drama"] }));

		const top = getTopGenres(map, 2);
		expect(top[0]).toBe("Drama");
		expect(top).toHaveLength(2);
	});
});

describe("aggregateDirectors", () => {
	it("counts and sorts directors", () => {
		const data = [
			makeEnrichedEntry({ directors: [{ name: "Fincher", id: 1, profilePath: null }] }),
			makeEnrichedEntry({ directors: [{ name: "Fincher", id: 1, profilePath: "/f.jpg" }] }),
			makeEnrichedEntry({ directors: [{ name: "Nolan", id: 2, profilePath: null }] }),
		];
		const result = aggregateDirectors(data);
		expect(result[0].name).toBe("Fincher");
		expect(result[0].count).toBe(2);
		expect(result[0].profilePath).toBe("/f.jpg");
		expect(result[1].name).toBe("Nolan");
		expect(result[1].count).toBe(1);
	});
});

describe("computeRatingDistribution", () => {
	it("counts ratings by emoji", () => {
		const entries = [
			makeDiaryEntry({ rating: "\u{1F929}" }),
			makeDiaryEntry({ rating: "\u{1F929}" }),
			makeDiaryEntry({ rating: "\u{1F60A}" }),
			makeDiaryEntry({ rating: "" }),
		];
		const dist = computeRatingDistribution(entries);
		const masterpiece = dist.find((d) => d.label === "Masterpiece");
		expect(masterpiece?.count).toBe(2);
		const enjoyed = dist.find((d) => d.label === "Enjoyed it");
		expect(enjoyed?.count).toBe(1);
	});

	it("returns all 6 ratings even with no data", () => {
		const dist = computeRatingDistribution([]);
		expect(dist).toHaveLength(6);
		expect(dist.every((d) => d.count === 0)).toBe(true);
	});
});

describe("findHiddenGems", () => {
	it("finds user-loved titles with low IMDb scores", () => {
		const entries = [
			makeDiaryEntry({ titleId: "movie-1", rating: "\u{1F929}" }), // score 10
		];
		const enriched = [makeEnrichedEntry({ titleId: "movie-1", mdblistRatings: { imdb: 5.0 } })];
		const gems = findHiddenGems(entries, enriched);
		expect(gems).toHaveLength(1);
		expect(gems[0].imdbScore).toBe(5.0);
	});

	it("excludes titles the user rated low", () => {
		const entries = [
			makeDiaryEntry({ titleId: "movie-1", rating: "\u{1F634}" }), // score 3
		];
		const enriched = [makeEnrichedEntry({ titleId: "movie-1", mdblistRatings: { imdb: 4.0 } })];
		expect(findHiddenGems(entries, enriched)).toHaveLength(0);
	});

	it("excludes titles with high IMDb scores", () => {
		const entries = [makeDiaryEntry({ titleId: "movie-1", rating: "\u{1F929}" })];
		const enriched = [makeEnrichedEntry({ titleId: "movie-1", mdblistRatings: { imdb: 8.0 } })];
		expect(findHiddenGems(entries, enriched)).toHaveLength(0);
	});

	it("limits to 5 results", () => {
		const entries = Array.from({ length: 10 }, (_, i) =>
			makeDiaryEntry({ id: `e-${i}`, titleId: `movie-${i}`, rating: "\u{1F929}" }),
		);
		const enriched = Array.from({ length: 10 }, (_, i) =>
			makeEnrichedEntry({ titleId: `movie-${i}`, mdblistRatings: { imdb: 3.0 + i * 0.1 } }),
		);
		expect(findHiddenGems(entries, enriched).length).toBeLessThanOrEqual(5);
	});
});

describe("computeDecadeBreakdown", () => {
	it("groups by decade", () => {
		const entries = [
			makeDiaryEntry({ titleId: "movie-1", year: 1999 }),
			makeDiaryEntry({ titleId: "movie-2", year: 1995 }),
			makeDiaryEntry({ titleId: "movie-3", year: 2020 }),
		];
		const result = computeDecadeBreakdown(entries);
		const nineties = result.find((r) => r.decade === "1990s");
		const twenties = result.find((r) => r.decade === "2020s");
		expect(nineties?.count).toBe(2);
		expect(twenties?.count).toBe(1);
	});

	it("deduplicates by titleId", () => {
		const entries = [
			makeDiaryEntry({ titleId: "movie-1", year: 1999 }),
			makeDiaryEntry({ titleId: "movie-1", year: 1999 }),
		];
		const result = computeDecadeBreakdown(entries);
		expect(result[0].count).toBe(1);
	});

	it("skips entries without year", () => {
		const entries = [makeDiaryEntry({ titleId: "movie-1", year: null })];
		expect(computeDecadeBreakdown(entries)).toHaveLength(0);
	});
});

describe("computeMediaSplit", () => {
	it("splits movie and TV hours/counts", () => {
		const entries = [
			makeDiaryEntry({ titleId: "movie-1", mediaType: "movie" }),
			makeDiaryEntry({ titleId: "tv-1", mediaType: "tv" }),
			makeDiaryEntry({ titleId: "tv-2", mediaType: "tv" }),
		];
		const enriched = [
			makeEnrichedEntry({ titleId: "movie-1", runtime: 120 }),
			makeEnrichedEntry({ titleId: "tv-1", runtime: 45 }),
			makeEnrichedEntry({ titleId: "tv-2", runtime: 60 }),
		];
		const result = computeMediaSplit(entries, enriched);
		expect(result.movieCount).toBe(1);
		expect(result.tvCount).toBe(2);
		expect(result.movieHours).toBe(2);
		expect(result.tvHours).toBe(2); // (45+60)/60 = 1.75 → rounds to 2
	});
});

describe("groupEntriesByTime", () => {
	it("counts by day of week, hour, and month", () => {
		const entries = [
			makeDiaryEntry({ watchedAt: "2024-03-15T20:00:00Z" }), // Friday in UTC
			makeDiaryEntry({ watchedAt: "2024-03-15T14:00:00Z" }),
		];
		const result = groupEntriesByTime(entries);

		expect(result.dayCounts).toHaveLength(7);
		expect(result.hourCounts).toHaveLength(24);
		expect(result.monthCounts.get("2024-03")).toBe(2);

		// Total across all days should equal entry count
		const totalDays = result.dayCounts.reduce((a, b) => a + b, 0);
		expect(totalDays).toBe(2);
	});

	it("handles empty entries", () => {
		const result = groupEntriesByTime([]);
		expect(result.dayCounts.every((c) => c === 0)).toBe(true);
		expect(result.hourCounts.every((c) => c === 0)).toBe(true);
		expect(result.monthCounts.size).toBe(0);
	});
});
