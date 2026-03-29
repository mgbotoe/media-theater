import type { EnrichedDiaryEntry } from "@/app/api/stats/enrich/route";
import type { DiaryEntry } from "@/lib/hooks/use-diary";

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
