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
export function computeDecadeBreakdown(entries: DiaryEntry[]): { decade: string; count: number }[] {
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

/** Compute taste profile radar axes (0-100 each) */
export function computeTasteProfile(
	entries: DiaryEntry[],
	enrichedData: EnrichedDiaryEntry[],
): { explorer: number; critic: number; deepCut: number; marathon: number; timeTraveler: number } {
	if (entries.length === 0) {
		return { explorer: 0, critic: 0, deepCut: 0, marathon: 0, timeTraveler: 0 };
	}

	// Explorer: genre diversity from enriched data
	const allGenres = new Set<string>();
	let obscureCount = 0;
	let imdbRatedCount = 0;
	for (const e of enrichedData) {
		for (const g of e.genres) allGenres.add(g);
		const imdb = e.mdblistRatings?.imdb;
		if (imdb !== undefined && imdb !== null) {
			imdbRatedCount++;
			if (imdb < 6.5) obscureCount++;
		}
	}
	const explorer = Math.min(100, Math.round((allGenres.size / 15) * 100));
	const deepCut = imdbRatedCount > 0 ? Math.round((obscureCount / imdbRatedCount) * 100) : 0;

	// Single pass over entries for critic, marathon, timeTraveler
	let ratingSum = 0;
	let ratingCount = 0;
	let tvCount = 0;
	let preModernCount = 0;
	let totalWithYear = 0;
	const seenTitles = new Set<string>();

	for (const e of entries) {
		// Critic
		if (e.rating && EMOJI_SCORES[e.rating] !== undefined) {
			ratingSum += EMOJI_SCORES[e.rating] ?? 5;
			ratingCount++;
		}
		// Marathon
		if (e.mediaType === "tv") tvCount++;
		// Time Traveler (unique titles only)
		if (!seenTitles.has(e.titleId) && e.year) {
			seenTitles.add(e.titleId);
			totalWithYear++;
			if (e.year < 2010) preModernCount++;
		}
	}

	let critic = 50;
	if (ratingCount > 0) {
		const avgScore = ratingSum / ratingCount;
		critic = Math.round(Math.max(0, Math.min(100, ((10 - avgScore) / 8) * 100)));
	}
	const marathon = Math.round((tvCount / entries.length) * 100);
	const timeTraveler = totalWithYear > 0 ? Math.round((preModernCount / totalWithYear) * 100) : 0;

	return { explorer, critic, deepCut, marathon, timeTraveler };
}

/** Build a map of YYYY-MM-DD → watch count */
export function computeDayCounts(entries: { watchedAt: string }[]): Map<string, number> {
	const counts = new Map<string, number>();
	for (const e of entries) {
		if (!e.watchedAt) continue;
		const day = e.watchedAt.slice(0, 10);
		counts.set(day, (counts.get(day) || 0) + 1);
	}
	return counts;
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
