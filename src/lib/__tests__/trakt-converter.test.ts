import { describe, expect, it } from "vitest";
import { convertTraktBatch } from "@/lib/trakt-converter";
import type { TraktHistoryItem } from "@/types/trakt";

function makeHistoryItem(overrides: Partial<TraktHistoryItem> = {}): TraktHistoryItem {
	return {
		id: 1,
		watched_at: "2024-03-15T20:00:00.000Z",
		action: "watch",
		type: "movie",
		movie: {
			title: "Fight Club",
			year: 1999,
			ids: { trakt: 1, slug: "fight-club", imdb: "tt0137523", tmdb: 550 },
		},
		...overrides,
	};
}

describe("convertTraktBatch", () => {
	it("converts movie items with TMDB IDs", () => {
		const result = convertTraktBatch([makeHistoryItem()]);
		expect(result.entries).toHaveLength(1);
		expect(result.entries[0].titleId).toBe("movie-550");
		expect(result.entries[0].title).toBe("Fight Club");
		expect(result.entries[0].mediaType).toBe("movie");
		expect(result.entries[0].source).toBe("trakt");
		expect(result.stats.converted).toBe(1);
	});

	it("converts TV episode items", () => {
		const item = makeHistoryItem({
			type: "episode",
			movie: undefined,
			show: {
				title: "Breaking Bad",
				year: 2008,
				ids: { trakt: 2, slug: "breaking-bad", imdb: "tt0903747", tmdb: 1396 },
			},
			episode: {
				season: 1,
				number: 1,
				title: "Pilot",
				ids: { trakt: 100, tvdb: null, imdb: null, tmdb: null },
			},
		});
		const result = convertTraktBatch([item]);
		expect(result.entries).toHaveLength(1);
		expect(result.entries[0].titleId).toBe("tv-1396");
		expect(result.entries[0].notes).toContain("S1E1");
	});

	it("puts items without TMDB ID but with IMDB ID into unresolved", () => {
		const item = makeHistoryItem({
			movie: {
				title: "Obscure Film",
				year: 2020,
				ids: { trakt: 999, slug: "obscure", imdb: "tt9999999", tmdb: null },
			},
		});
		const result = convertTraktBatch([item]);
		expect(result.entries).toHaveLength(0);
		expect(result.unresolved).toHaveLength(1);
		expect(result.unresolved[0].imdbId).toBe("tt9999999");
		expect(result.stats.missingTmdbHasImdb).toBe(1);
	});

	it("drops items with no IDs at all", () => {
		const item = makeHistoryItem({
			movie: {
				title: "Ghost Film",
				year: 2020,
				ids: { trakt: 888, slug: "ghost", imdb: null, tmdb: null },
			},
		});
		const result = convertTraktBatch([item]);
		expect(result.entries).toHaveLength(0);
		expect(result.unresolved).toHaveLength(0);
		expect(result.stats.droppedNoIds).toBe(1);
	});

	it("deduplicates scrobbles within 2-minute window", () => {
		const items = [
			makeHistoryItem({ id: 1, watched_at: "2024-03-15T20:00:00.000Z" }),
			makeHistoryItem({ id: 2, watched_at: "2024-03-15T20:01:30.000Z" }), // 1.5min later
		];
		const result = convertTraktBatch(items);
		expect(result.entries).toHaveLength(1);
		expect(result.stats.scrobbleDeduped).toBe(1);
	});

	it("keeps entries outside scrobble window", () => {
		const items = [
			makeHistoryItem({ id: 1, watched_at: "2024-03-15T20:00:00.000Z" }),
			makeHistoryItem({ id: 2, watched_at: "2024-03-15T22:00:00.000Z" }), // 2 hours later
		];
		const result = convertTraktBatch(items);
		expect(result.entries).toHaveLength(2);
		expect(result.stats.scrobbleDeduped).toBe(0);
	});

	it("handles empty history", () => {
		const result = convertTraktBatch([]);
		expect(result.entries).toHaveLength(0);
		expect(result.stats.total).toBe(0);
	});

	it("tracks stats accurately for mixed batch", () => {
		const items = [
			makeHistoryItem({ id: 1 }), // has TMDB
			makeHistoryItem({
				id: 2,
				movie: {
					title: "A",
					year: 2020,
					ids: { trakt: 2, slug: "a", imdb: "tt111", tmdb: null },
				},
			}), // IMDB only
			makeHistoryItem({
				id: 3,
				movie: {
					title: "B",
					year: 2020,
					ids: { trakt: 3, slug: "b", imdb: null, tmdb: null },
				},
			}), // no IDs
		];
		const result = convertTraktBatch(items);
		expect(result.stats.total).toBe(3);
		expect(result.stats.converted).toBe(1);
		expect(result.stats.missingTmdbHasImdb).toBe(1);
		expect(result.stats.droppedNoIds).toBe(1);
	});
});
