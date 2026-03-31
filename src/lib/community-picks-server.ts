import { getListItems, getTopLists } from "@/lib/mdblist";
import { getTitlePoster } from "@/lib/tmdb";
import { slugify } from "@/lib/utils";
import type { MediaCard } from "@/types/media";

/**
 * Server-side community picks — identical for all users, changes hourly.
 * Fetched once per ISR rebuild instead of 29 client-side calls per visitor.
 */
export async function getServerCommunityPicks(): Promise<MediaCard[]> {
	const topLists = await getTopLists(10);
	if (!topLists || topLists.length === 0) return [];

	// Fetch items from top lists and count cross-list appearances
	const titleAppearances = new Map<
		string,
		{ count: number; title: string; tmdbId: number; type: "movie" | "tv" }
	>();

	const listResults = await Promise.all(
		topLists.slice(0, 8).map((list) => getListItems(list.id, { limit: 20 })),
	);

	for (const items of listResults) {
		if (!items) continue;
		for (const item of items) {
			if (!item.ids.tmdb) continue;
			const type = item.mediatype === "show" ? ("tv" as const) : ("movie" as const);
			const key = slugify(type, item.ids.tmdb);
			const existing = titleAppearances.get(key);
			if (existing) {
				existing.count++;
			} else {
				titleAppearances.set(key, { count: 1, title: item.title, tmdbId: item.ids.tmdb, type });
			}
		}
	}

	// Filter to titles appearing on 2+ lists, interleave movies and TV
	const all = Array.from(titleAppearances.values()).sort((a, b) => b.count - a.count);

	let movies = all.filter((t) => t.type === "movie" && t.count >= 2);
	let shows = all.filter((t) => t.type === "tv" && t.count >= 2);

	if (movies.length < 3) {
		movies = all.filter((t) => t.type === "movie").slice(0, 10);
	}
	if (shows.length < 3) {
		shows = all.filter((t) => t.type === "tv").slice(0, 10);
	}

	const popular: typeof all = [];
	let mi = 0;
	let si = 0;
	while (popular.length < 20 && (mi < movies.length || si < shows.length)) {
		if (mi < movies.length) popular.push(movies[mi++]);
		if (popular.length < 20 && si < shows.length) popular.push(shows[si++]);
	}

	// Fetch posters — benefits from Phase 2 dedup (coalesces with hero/trending)
	const cards: MediaCard[] = await Promise.all(
		popular.map(async (item) => {
			const posterPath = await getTitlePoster(item.type, item.tmdbId).catch(() => null);
			return {
				id: slugify(item.type, item.tmdbId),
				title: item.title,
				posterPath,
				year: null,
				mediaType: item.type,
				score: null,
				genres: [],
			};
		}),
	);

	return cards;
}
