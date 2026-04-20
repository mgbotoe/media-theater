import type { DiaryEntry } from "@/lib/hooks/use-diary";
import type { MediaCard } from "@/types/media";

export interface WatchedContext {
	watchedMovieIds: Set<string>;
	completedShowIds: Set<string>;
}

/**
 * Build the ctx object from raw diary entries + Trakt-completion set.
 * TV completion comes exclusively from Trakt progress (completedShowIds), not diary entries.
 * A single diary entry for a TV show represents a partial watch — not completion.
 */
export function buildWatchedContext(
	entries: DiaryEntry[],
	completedShowIds: Set<string>,
): WatchedContext {
	const watchedMovieIds = new Set(
		entries.filter((e) => e.mediaType === "movie").map((e) => e.titleId),
	);
	return { watchedMovieIds, completedShowIds };
}

/**
 * Returns true if the item should be hidden from discovery rows.
 *
 * Movies: hide if any diary entry exists (rewatching not desired for discovery).
 * TV: hide ONLY if Trakt marks the show fully complete (completedShowIds).
 *   - Diary-entry alone is insufficient: single entries often represent partial watches.
 *   - Trakt auto-un-completes when new episodes drop, so currently-airing shows
 *     re-enter discovery without any special-case logic here.
 */
export function shouldHideForDiscovery(item: MediaCard, ctx: WatchedContext): boolean {
	if (item.mediaType === "movie") {
		return ctx.watchedMovieIds.has(item.id);
	}
	// TV: only Trakt-completion signals a fully-watched show
	return ctx.completedShowIds.has(item.id);
}
