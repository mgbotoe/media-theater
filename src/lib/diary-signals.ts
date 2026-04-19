import type { DiaryEntry } from "@/lib/hooks/use-diary";

export interface RewatchSignal {
	titleId: string;
	title: string;
	mediaType: "movie" | "tv";
	count: number;
}

export interface CompletedShowSignal {
	titleId: string;
	title: string;
}

/**
 * Rewatches: titleIds appearing ≥ 2× in active diary entries.
 * Sorted by count desc. Skips entries with blank titles (skeleton rows from id-only fetch).
 */
export function extractRewatches(entries: DiaryEntry[]): RewatchSignal[] {
	const counts = new Map<string, RewatchSignal>();

	for (const e of entries) {
		if (!e.title) continue; // skeleton row — watchedAt and title are blank until full fetch
		const existing = counts.get(e.titleId);
		if (existing) {
			existing.count++;
		} else {
			counts.set(e.titleId, {
				titleId: e.titleId,
				title: e.title,
				mediaType: e.mediaType,
				count: 1,
			});
		}
	}

	return [...counts.values()].filter((s) => s.count >= 2).sort((a, b) => b.count - a.count);
}

/**
 * Completed TV shows: intersection of Trakt-completed IDs and diary entries.
 * Returns shows that the user has finished and have a diary record (for title lookup).
 * Ordered by most recently watched in diary.
 *
 * completedIds uses the slug format "tv-{tmdbId}" — same as DiaryEntry.titleId.
 */
export function extractCompletedShows(
	completedIds: Set<string>,
	entries: DiaryEntry[],
): CompletedShowSignal[] {
	const seen = new Set<string>();
	const result: CompletedShowSignal[] = [];

	for (const e of entries) {
		if (e.mediaType !== "tv") continue;
		if (!completedIds.has(e.titleId)) continue;
		if (seen.has(e.titleId)) continue;
		if (!e.title) continue;
		seen.add(e.titleId);
		result.push({ titleId: e.titleId, title: e.title });
	}

	return result;
}

/**
 * Extract the 90-day diary window for pattern analysis.
 * Returns entries with valid watchedAt in the last 90 days, capped at 30 for API fan-out.
 * Requires full entries (non-blank watchedAt); skeleton rows are excluded.
 */
export function extractRecentForPatterns(entries: DiaryEntry[]): DiaryEntry[] {
	const cutoff = Date.now() - 90 * 24 * 60 * 60 * 1000;
	return entries
		.filter((e) => e.watchedAt && new Date(e.watchedAt).getTime() > cutoff)
		.sort((a, b) => new Date(b.watchedAt).getTime() - new Date(a.watchedAt).getTime())
		.slice(0, 30);
}
