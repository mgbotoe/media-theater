import type { EnrichedDiaryEntry } from "@/app/api/stats/enrich/route";
import type { DiaryEntry } from "@/lib/hooks/use-diary";
import { EMOJI_RATINGS, EMOJI_SCORES } from "@/lib/ratings";

/** Calculate watching streaks from diary entries */
export function calculateStreaks(entries: DiaryEntry[]): {
	maxStreak: number;
	currentStreak: number;
} {
	const sortedDates = [
		...new Set(entries.map((e) => new Date(e.watchedAt).toISOString().split("T")[0])),
	].sort();

	if (sortedDates.length === 0) return { maxStreak: 0, currentStreak: 0 };

	let currentStreak = 1;
	let maxStreak = 1;

	for (let i = 1; i < sortedDates.length; i++) {
		const diff =
			(new Date(sortedDates[i]).getTime() - new Date(sortedDates[i - 1]).getTime()) / 86400000;
		if (diff === 1) {
			currentStreak++;
			maxStreak = Math.max(maxStreak, currentStreak);
		} else {
			currentStreak = 1;
		}
	}
	// Capture trailing streak
	maxStreak = Math.max(maxStreak, currentStreak);

	const today = new Date().toISOString().split("T")[0];
	const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
	const lastDate = sortedDates[sortedDates.length - 1];
	const isActive = lastDate === today || lastDate === yesterday;

	return {
		maxStreak,
		currentStreak: isActive ? currentStreak : 0,
	};
}

/** Aggregate genre counts from enriched data */
export function aggregateGenres(enrichedData: EnrichedDiaryEntry[]): Map<string, number> {
	const counts = new Map<string, number>();
	for (const item of enrichedData) {
		for (const genre of item.genres) {
			counts.set(genre, (counts.get(genre) || 0) + 1);
		}
	}
	return counts;
}

/** Aggregate actor counts from enriched data */
export function aggregateActors(enrichedData: EnrichedDiaryEntry[]): Map<string, number> {
	const counts = new Map<string, number>();
	for (const item of enrichedData) {
		for (const actor of item.cast) {
			counts.set(actor.name, (counts.get(actor.name) || 0) + 1);
		}
	}
	return counts;
}

/** Get top N genre names from an enriched map */
export function getTopGenres(
	enrichedMap: Map<string, EnrichedDiaryEntry>,
	count: number,
): string[] {
	const genreCounts = new Map<string, number>();
	for (const entry of enrichedMap.values()) {
		for (const genre of entry.genres) {
			genreCounts.set(genre, (genreCounts.get(genre) || 0) + 1);
		}
	}
	return [...genreCounts.entries()]
		.sort((a, b) => b[1] - a[1])
		.slice(0, count)
		.map(([name]) => name);
}

/** Aggregate director counts from enriched data */
export function aggregateDirectors(
	enrichedData: EnrichedDiaryEntry[],
): { name: string; id: number; profilePath: string | null; count: number }[] {
	const map = new Map<string, { id: number; profilePath: string | null; count: number }>();
	for (const item of enrichedData) {
		for (const dir of item.directors) {
			const existing = map.get(dir.name);
			if (existing) {
				existing.count++;
				if (!existing.profilePath && dir.profilePath) existing.profilePath = dir.profilePath;
			} else {
				map.set(dir.name, { id: dir.id, profilePath: dir.profilePath ?? null, count: 1 });
			}
		}
	}
	return [...map.entries()]
		.map(([name, data]) => ({ name, ...data }))
		.sort((a, b) => b.count - a.count);
}

/** Compute rating distribution from diary entries */
export function computeRatingDistribution(
	entries: DiaryEntry[],
): { emoji: string; label: string; count: number }[] {
	const counts = new Map<string, number>();
	for (const e of entries) {
		if (e.rating) counts.set(e.rating, (counts.get(e.rating) || 0) + 1);
	}
	// Return in order of EMOJI_RATINGS (high to low)
	return EMOJI_RATINGS.map((r) => ({
		emoji: r.emoji,
		label: r.label,
		count: counts.get(r.emoji) || 0,
	}));
}

/** Find hidden gems: user rated high but MDBList scores low */
export function findHiddenGems(
	entries: DiaryEntry[],
	enrichedData: EnrichedDiaryEntry[],
): { entry: DiaryEntry; imdbScore: number }[] {
	const enrichedMap = new Map(enrichedData.map((e) => [e.titleId, e]));
	const seen = new Set<string>();
	const gems: { entry: DiaryEntry; imdbScore: number }[] = [];

	for (const e of entries) {
		if (seen.has(e.titleId) || !e.rating) continue;
		seen.add(e.titleId);

		const score = EMOJI_SCORES[e.rating];
		if (score === undefined || score < 7) continue; // user must rate highly

		const enriched = enrichedMap.get(e.titleId);
		const imdb = enriched?.mdblistRatings?.imdb;
		if (imdb === undefined || imdb === null || imdb >= 6.5) continue; // must be underrated

		gems.push({ entry: e, imdbScore: imdb });
	}

	return gems.sort((a, b) => a.imdbScore - b.imdbScore).slice(0, 5);
}

/** Compute decade breakdown from diary entries */
export function computeDecadeBreakdown(
	entries: DiaryEntry[],
): { decade: string; count: number }[] {
	const counts = new Map<string, number>();
	const seen = new Set<string>();
	for (const e of entries) {
		if (seen.has(e.titleId) || !e.year) continue;
		seen.add(e.titleId);
		const decade = `${Math.floor(e.year / 10) * 10}s`;
		counts.set(decade, (counts.get(decade) || 0) + 1);
	}
	return [...counts.entries()]
		.map(([decade, count]) => ({ decade, count }))
		.sort((a, b) => b.count - a.count);
}

/** Compute movie vs TV hours split */
export function computeMediaSplit(
	entries: DiaryEntry[],
	enrichedData: EnrichedDiaryEntry[],
): { movieHours: number; tvHours: number; movieCount: number; tvCount: number } {
	const enrichedMap = new Map(enrichedData.map((e) => [e.titleId, e]));
	let movieMinutes = 0;
	let tvMinutes = 0;
	let movieCount = 0;
	let tvCount = 0;

	for (const e of entries) {
		const enriched = enrichedMap.get(e.titleId);
		const runtime = enriched?.runtime ?? 0;
		if (e.mediaType === "movie") {
			movieMinutes += runtime;
			movieCount++;
		} else {
			tvMinutes += runtime;
			tvCount++;
		}
	}

	return {
		movieHours: Math.round(movieMinutes / 60),
		tvHours: Math.round(tvMinutes / 60),
		movieCount,
		tvCount,
	};
}

/** Group diary entries by time dimensions */
export function groupEntriesByTime(entries: DiaryEntry[]): {
	dayCounts: number[];
	hourCounts: number[];
	monthCounts: Map<string, number>;
} {
	const dayCounts = Array(7).fill(0) as number[];
	const hourCounts = Array(24).fill(0) as number[];
	const monthCounts = new Map<string, number>();

	for (const entry of entries) {
		const date = new Date(entry.watchedAt);
		dayCounts[date.getDay()]++;
		hourCounts[date.getHours()]++;

		const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
		monthCounts.set(monthKey, (monthCounts.get(monthKey) || 0) + 1);
	}

	return { dayCounts, hourCounts, monthCounts };
}
