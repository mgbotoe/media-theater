import { describe, expect, it } from "vitest";
import { type FlatEpisode, unflattenProgress } from "@/lib/hooks/tv-progress-context";

describe("unflattenProgress", () => {
	it("groups episodes by showId", () => {
		const items: FlatEpisode[] = [
			{
				showId: "tv-1396",
				seasonNumber: 1,
				episodeNumber: 1,
				watchedAt: "2024-01-01T00:00:00Z",
				updatedAt: 1000,
				deletedAt: null,
			},
			{
				showId: "tv-1396",
				seasonNumber: 1,
				episodeNumber: 2,
				watchedAt: "2024-01-02T00:00:00Z",
				updatedAt: 1001,
				deletedAt: null,
			},
			{
				showId: "tv-1399",
				seasonNumber: 1,
				episodeNumber: 1,
				watchedAt: "2024-01-03T00:00:00Z",
				updatedAt: 1002,
				deletedAt: null,
			},
		];

		const result = unflattenProgress(items);

		expect(Object.keys(result)).toHaveLength(2);
		expect(result["tv-1396"].episodes).toHaveLength(2);
		expect(result["tv-1399"].episodes).toHaveLength(1);
	});

	it("deduplicates same episode keeping latest by updatedAt", () => {
		const items: FlatEpisode[] = [
			{
				showId: "tv-1396",
				seasonNumber: 1,
				episodeNumber: 1,
				watchedAt: "2024-01-01T00:00:00Z",
				updatedAt: 1000,
				deletedAt: null,
			},
			{
				showId: "tv-1396",
				seasonNumber: 1,
				episodeNumber: 1,
				watchedAt: "2024-01-05T00:00:00Z",
				updatedAt: 2000,
				deletedAt: null,
			},
		];

		const result = unflattenProgress(items);

		expect(result["tv-1396"].episodes).toHaveLength(1);
		expect(result["tv-1396"].episodes[0].updatedAt).toBe(2000);
		expect(result["tv-1396"].episodes[0].watchedAt).toBe("2024-01-05T00:00:00Z");
	});

	it("keeps older version if updatedAt is older (out-of-order items)", () => {
		const items: FlatEpisode[] = [
			{
				showId: "tv-1396",
				seasonNumber: 1,
				episodeNumber: 1,
				watchedAt: "2024-01-05T00:00:00Z",
				updatedAt: 2000,
				deletedAt: null,
			},
			{
				showId: "tv-1396",
				seasonNumber: 1,
				episodeNumber: 1,
				watchedAt: "2024-01-01T00:00:00Z",
				updatedAt: 1000,
				deletedAt: null,
			},
		];

		const result = unflattenProgress(items);

		expect(result["tv-1396"].episodes[0].updatedAt).toBe(2000);
	});

	it("preserves soft-deleted episodes", () => {
		const items: FlatEpisode[] = [
			{
				showId: "tv-1396",
				seasonNumber: 1,
				episodeNumber: 1,
				watchedAt: "2024-01-01T00:00:00Z",
				updatedAt: 1000,
				deletedAt: 2000,
			},
		];

		const result = unflattenProgress(items);

		expect(result["tv-1396"].episodes[0].deletedAt).toBe(2000);
	});

	it("returns empty object for empty input", () => {
		expect(unflattenProgress([])).toEqual({});
	});

	it("handles multiple seasons of same show", () => {
		const items: FlatEpisode[] = [
			{
				showId: "tv-1396",
				seasonNumber: 1,
				episodeNumber: 1,
				watchedAt: "2024-01-01T00:00:00Z",
				updatedAt: 1000,
				deletedAt: null,
			},
			{
				showId: "tv-1396",
				seasonNumber: 2,
				episodeNumber: 1,
				watchedAt: "2024-01-02T00:00:00Z",
				updatedAt: 1001,
				deletedAt: null,
			},
			{
				showId: "tv-1396",
				seasonNumber: 1,
				episodeNumber: 2,
				watchedAt: "2024-01-03T00:00:00Z",
				updatedAt: 1002,
				deletedAt: null,
			},
		];

		const result = unflattenProgress(items);

		expect(result["tv-1396"].episodes).toHaveLength(3);
		const s1Episodes = result["tv-1396"].episodes.filter((e) => e.seasonNumber === 1);
		const s2Episodes = result["tv-1396"].episodes.filter((e) => e.seasonNumber === 2);
		expect(s1Episodes).toHaveLength(2);
		expect(s2Episodes).toHaveLength(1);
	});
});
