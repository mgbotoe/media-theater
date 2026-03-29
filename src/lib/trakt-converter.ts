import { DEFAULT_IMPORT_RATING } from "@/lib/ratings";
import { slugify } from "@/lib/utils";
import type { TraktHistoryItem } from "@/types/trakt";

export interface ImportStats {
	total: number;
	converted: number;
	missingTmdbHasImdb: number;
	droppedNoIds: number;
	scrobbleDeduped: number;
	resolvedViaImdb: number;
}

export interface DiaryImportEntry {
	titleId: string;
	title: string;
	posterPath: null;
	mediaType: "movie" | "tv";
	year: number;
	watchedAt: string;
	rating: string;
	notes: string;
	source: "trakt";
}

interface UnresolvedItem {
	imdbId: string;
	item: TraktHistoryItem;
}

interface ConvertResult {
	entries: DiaryImportEntry[];
	unresolved: UnresolvedItem[];
	stats: ImportStats;
}

function itemToEntry(
	type: "movie" | "tv",
	tmdbId: number,
	item: TraktHistoryItem,
): DiaryImportEntry {
	if (type === "movie" && item.movie) {
		return {
			titleId: slugify("movie", tmdbId),
			title: item.movie.title,
			posterPath: null,
			mediaType: "movie",
			year: item.movie.year,
			watchedAt: item.watched_at,
			rating: DEFAULT_IMPORT_RATING,
			notes: "Imported from Trakt",
			source: "trakt",
		};
	}
	const show = item.show!;
	return {
		titleId: slugify("tv", tmdbId),
		title: show.title,
		posterPath: null,
		mediaType: "tv",
		year: show.year,
		watchedAt: item.watched_at,
		rating: DEFAULT_IMPORT_RATING,
		notes: `Imported from Trakt (S${item.episode?.season}E${item.episode?.number})`,
		source: "trakt",
	};
}

function scrobbleDedup(entries: DiaryImportEntry[]): {
	deduped: DiaryImportEntry[];
	removedCount: number;
} {
	const SCROBBLE_WINDOW_MS = 2 * 60 * 1000; // 2 minutes — catch true scrobble glitches only
	const deduped: DiaryImportEntry[] = [];
	const lastSeen = new Map<string, number>();
	let removedCount = 0;

	for (const entry of entries) {
		const prevTime = lastSeen.get(entry.titleId);
		const entryTime = new Date(entry.watchedAt).getTime();
		if (prevTime !== undefined && Math.abs(entryTime - prevTime) < SCROBBLE_WINDOW_MS) {
			removedCount++;
			continue;
		}
		lastSeen.set(entry.titleId, entryTime);
		deduped.push(entry);
	}

	return { deduped, removedCount };
}

/** Convert a batch of Trakt history items. Returns entries + items needing IMDB resolution. */
export function convertTraktBatch(history: TraktHistoryItem[]): ConvertResult {
	const entries: DiaryImportEntry[] = [];
	const unresolved: UnresolvedItem[] = [];
	const stats: ImportStats = {
		total: history.length,
		converted: 0,
		missingTmdbHasImdb: 0,
		droppedNoIds: 0,
		scrobbleDeduped: 0,
		resolvedViaImdb: 0,
	};

	for (const item of history) {
		const tmdbId = item.type === "movie" ? item.movie?.ids.tmdb : item.show?.ids.tmdb;
		const imdbId = item.type === "movie" ? item.movie?.ids.imdb : item.show?.ids.imdb;

		if (tmdbId) {
			const type = item.type === "movie" ? ("movie" as const) : ("tv" as const);
			entries.push(itemToEntry(type, tmdbId, item));
			stats.converted++;
		} else if (imdbId) {
			unresolved.push({ imdbId, item });
			stats.missingTmdbHasImdb++;
		} else {
			stats.droppedNoIds++;
		}
	}

	const { deduped, removedCount } = scrobbleDedup(entries);
	stats.scrobbleDeduped = removedCount;

	return { entries: deduped, unresolved, stats };
}

/** Resolve IMDB IDs → TMDB IDs via server API, then convert to diary entries. */
export async function resolveImdbItems(unresolved: UnresolvedItem[]): Promise<{
	entries: DiaryImportEntry[];
	resolvedMap: Map<string, number>;
	resolvedCount: number;
}> {
	if (unresolved.length === 0) return { entries: [], resolvedMap: new Map(), resolvedCount: 0 };

	const uniqueImdbIds = [...new Set(unresolved.map((u) => u.imdbId))];

	try {
		const res = await fetch("/api/tmdb/resolve-ids", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ imdbIds: uniqueImdbIds }),
		});
		if (!res.ok) return { entries: [], resolvedMap: new Map(), resolvedCount: 0 };

		const { resolved } = (await res.json()) as {
			resolved: Record<string, { tmdbId: number; type: "movie" | "tv" }>;
		};

		const resolvedMap = new Map<string, number>();
		const entries: DiaryImportEntry[] = [];
		let resolvedCount = 0;

		for (const { imdbId, item } of unresolved) {
			const mapping = resolved[imdbId];
			if (mapping) {
				resolvedMap.set(imdbId, mapping.tmdbId);
				entries.push(itemToEntry(mapping.type, mapping.tmdbId, item));
				resolvedCount++;
			}
		}

		const { deduped } = scrobbleDedup(entries);
		return { entries: deduped, resolvedMap, resolvedCount };
	} catch {
		return { entries: [], resolvedMap: new Map(), resolvedCount: 0 };
	}
}

/** Full pipeline: convert + resolve IMDB fallbacks + log diagnostics. */
export async function convertTraktWithFallback(history: TraktHistoryItem[]): Promise<{
	entries: DiaryImportEntry[];
	resolvedImdbMap: Map<string, number>;
	stats: ImportStats;
}> {
	const result = convertTraktBatch(history);
	let resolvedImdbMap = new Map<string, number>();

	if (result.unresolved.length > 0) {
		const {
			entries: resolvedEntries,
			resolvedMap,
			resolvedCount,
		} = await resolveImdbItems(result.unresolved);
		result.entries.push(...resolvedEntries);
		result.stats.resolvedViaImdb = resolvedCount;
		resolvedImdbMap = resolvedMap;
	}

	const unresolvedRemaining = result.stats.missingTmdbHasImdb - result.stats.resolvedViaImdb;
	console.log(
		`[TraktImport] ${result.stats.total} items → ` +
			`${result.stats.converted} TMDB + ${result.stats.resolvedViaImdb} IMDB-resolved + ` +
			`${result.stats.scrobbleDeduped} scrobble-deduped, ` +
			`${unresolvedRemaining} unresolved IMDB, ${result.stats.droppedNoIds} no IDs → ` +
			`${result.entries.length} final entries`,
	);

	return { entries: result.entries, resolvedImdbMap, stats: result.stats };
}
