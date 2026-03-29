"use client";

import { useEffect, useRef } from "react";
import { importTvProgress } from "@/lib/hooks/tv-progress-import";
import { updateStoredToken } from "@/lib/hooks/use-auth";
import { useDiary } from "@/lib/hooks/use-diary";
import { DEFAULT_IMPORT_RATING } from "@/lib/ratings";
import { slugify } from "@/lib/utils";
import type { TraktHistoryItem, TraktOAuthToken } from "@/types/trakt";

const TOKEN_KEY = "cinevault-trakt-token";
const LAST_SYNC_KEY = "cinevault-trakt-last-sync";
const TV_PROGRESS_KEY = "cinevault-tv-progress";
const TRAKT_PROGRESS_KEY = "cinevault-trakt-show-progress";
const MIN_SYNC_INTERVAL = 15 * 60 * 1000; // 15 minutes

function convertTraktToEntries(history: TraktHistoryItem[]) {
	const entries = history
		.filter((item) => {
			if (item.type === "movie" && item.movie?.ids.tmdb) return true;
			if (item.type === "episode" && item.show?.ids.tmdb) return true;
			return false;
		})
		.map((item) => {
			if (item.type === "movie" && item.movie) {
				return {
					titleId: slugify("movie", item.movie.ids.tmdb!),
					title: item.movie.title,
					posterPath: null,
					mediaType: "movie" as const,
					year: item.movie.year,
					watchedAt: item.watched_at,
					rating: DEFAULT_IMPORT_RATING,
					notes: "Imported from Trakt",
				};
			}
			const show = item.show!;
			return {
				titleId: slugify("tv", show.ids.tmdb!),
				title: show.title,
				posterPath: null,
				mediaType: "tv" as const,
				year: show.year,
				watchedAt: item.watched_at,
				rating: DEFAULT_IMPORT_RATING,
				notes: `Imported from Trakt (S${item.episode?.season}E${item.episode?.number})`,
			};
		});

	// Deduplicate scrobble glitches: collapse watches of the same title within 2 hours
	const SCROBBLE_WINDOW_MS = 2 * 60 * 60 * 1000;
	const deduped: typeof entries = [];
	const lastSeen = new Map<string, number>();

	for (const entry of entries) {
		const prevTime = lastSeen.get(entry.titleId);
		const entryTime = new Date(entry.watchedAt).getTime();
		if (prevTime !== undefined && Math.abs(entryTime - prevTime) < SCROBBLE_WINDOW_MS) {
			continue;
		}
		lastSeen.set(entry.titleId, entryTime);
		deduped.push(entry);
	}

	return deduped;
}

/** Collect TMDB→Trakt ID mappings from history items and save to server. */
function collectIdMappings(items: TraktHistoryItem[]): { tmdbId: number; traktId: number }[] {
	const seen = new Set<number>();
	const mappings: { tmdbId: number; traktId: number }[] = [];
	for (const item of items) {
		if (item.type === "episode" && item.show?.ids.tmdb && item.show?.ids.trakt) {
			const tmdbId = item.show.ids.tmdb;
			if (!seen.has(tmdbId)) {
				seen.add(tmdbId);
				mappings.push({ tmdbId, traktId: item.show.ids.trakt });
			}
		}
	}
	return mappings;
}

/** Fetch Trakt progress for all tracked TV shows and save to localStorage. */
async function syncTraktProgress(accessToken: string) {
	try {
		// Collect TV show IDs from both tv-progress and diary
		const tmdbIdSet = new Set<number>();

		// From tv-progress (episode-level tracking)
		try {
			const raw = localStorage.getItem(TV_PROGRESS_KEY);
			if (raw) {
				for (const key of Object.keys(JSON.parse(raw) as Record<string, unknown>)) {
					const id = Number(key.replace(/^tv-/, ""));
					if (!Number.isNaN(id) && id > 0) tmdbIdSet.add(id);
				}
			}
		} catch {}

		// From diary (watched TV shows)
		try {
			const raw = localStorage.getItem("cinevault-diary");
			if (raw) {
				const entries = JSON.parse(raw) as { titleId: string; mediaType: string }[];
				for (const e of entries) {
					if (e.mediaType === "tv") {
						const id = Number(e.titleId.replace(/^tv-/, ""));
						if (!Number.isNaN(id) && id > 0) tmdbIdSet.add(id);
					}
				}
			}
		} catch {}

		const tmdbIds = Array.from(tmdbIdSet);
		if (tmdbIds.length === 0) return;

		// Chunk IDs to avoid URL length limits (50 per batch)
		const CHUNK_SIZE = 50;
		const allResults: Record<string, { progress: unknown; remaining: number }> = {};

		for (let i = 0; i < tmdbIds.length; i += CHUNK_SIZE) {
			const chunk = tmdbIds.slice(i, i + CHUNK_SIZE);
			try {
				const res = await fetch(`/api/trakt/show-progress?tmdbIds=${chunk.join(",")}&meta=true`, {
					headers: { Authorization: `Bearer ${accessToken}` },
				});
				if (!res.ok) continue;

				const data = (await res.json()) as {
					results: Record<string, { progress: unknown; remaining: number }>;
					newToken?: string;
				};

				if (data.newToken) {
					updateStoredToken(data.newToken);
				}

				Object.assign(allResults, data.results);
			} catch {
				// continue with remaining chunks
			}
		}

		if (Object.keys(allResults).length === 0) return;

		// Only save in-progress shows — completed shows don't need caching
		// (badge just checks remaining === 0, which is the default/absent state)
		const now = Date.now();
		const toSave: Record<string, unknown> = {};

		for (const [tmdbId, entry] of Object.entries(allResults)) {
			if (entry.remaining <= 0) continue;

			const progress = entry.progress as {
				aired: number;
				completed: number;
				last_watched_at: string | null;
				next_episode: unknown;
				seasons: { number: number; aired: number; completed: number }[];
			};

			toSave[tmdbId] = {
				progress: {
					aired: progress.aired,
					completed: progress.completed,
					last_watched_at: progress.last_watched_at,
					next_episode: progress.next_episode,
					seasons: progress.seasons.map((s) => ({
						number: s.number,
						aired: s.aired,
						completed: s.completed,
					})),
				},
				remaining: entry.remaining,
				cachedAt: now,
				...("show" in entry && entry.show ? { show: entry.show } : {}),
			};
		}

		try {
			localStorage.setItem(TRAKT_PROGRESS_KEY, JSON.stringify(toSave));
		} catch {
			console.error("[TraktSync] localStorage full, cannot save progress data");
		}

		// Dispatch storage event so mounted badges react
		window.dispatchEvent(new StorageEvent("storage", { key: TRAKT_PROGRESS_KEY }));
	} catch (err) {
		console.error("[TraktSync] syncTraktProgress error:", err);
	}
}

export function TraktAutoSync() {
	const { importEntries, loaded } = useDiary();
	const syncingRef = useRef(false);

	useEffect(() => {
		if (!loaded || syncingRef.current) return;

		const tokenRaw = localStorage.getItem(TOKEN_KEY);
		if (!tokenRaw) return;

		let token: TraktOAuthToken;
		try {
			token = JSON.parse(tokenRaw) as TraktOAuthToken;
		} catch {
			return;
		}

		// Check if enough time has passed since last sync
		const lastSync = localStorage.getItem(LAST_SYNC_KEY);
		const lastSyncTime = lastSync ? Number(lastSync) : 0;
		const now = Date.now();
		if (now - lastSyncTime < MIN_SYNC_INTERVAL) return;

		syncingRef.current = true;

		async function autoSync() {
			try {
				// Use last sync time as start_at to only fetch new items
				const startAt = lastSyncTime > 0 ? new Date(lastSyncTime).toISOString() : undefined;

				let page = 1;
				let totalPages = 1;
				let totalImported = 0;
				const allIdMappings: { tmdbId: number; traktId: number }[] = [];

				while (page <= totalPages) {
					const res = await fetch("/api/trakt/history", {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							accessToken: token.access_token,
							page,
							limit: 500,
							startAt,
						}),
					});

					if (!res.ok) break;

					const data: {
						items: TraktHistoryItem[];
						totalPages: number;
					} = await res.json();
					totalPages = data.totalPages;

					if (data.items.length === 0) break;

					// Collect TMDB→Trakt ID mappings
					allIdMappings.push(...collectIdMappings(data.items));

					// Import diary entries
					const batch = convertTraktToEntries(data.items);
					if (batch.length > 0) {
						importEntries(batch);
						totalImported += batch.length;
					}

					// Import TV episode progress
					const episodeBatch = data.items
						.filter((item) => item.type === "episode" && item.show?.ids.tmdb && item.episode)
						.map((item) => ({
							showId: slugify("tv", item.show!.ids.tmdb!),
							seasonNumber: item.episode!.season,
							episodeNumber: item.episode!.number,
							watchedAt: item.watched_at,
						}));
					if (episodeBatch.length > 0) {
						importTvProgress(episodeBatch);
					}

					page++;
				}

				// Save ID mappings to server (fire-and-forget)
				if (allIdMappings.length > 0) {
					fetch("/api/trakt/id-map", {
						method: "POST",
						headers: {
							"Content-Type": "application/json",
							Authorization: `Bearer ${token.access_token}`,
						},
						body: JSON.stringify({ mappings: allIdMappings }),
					}).catch(() => {});
				}

				localStorage.setItem(LAST_SYNC_KEY, String(Date.now()));

				if (totalImported > 0) {
					console.log(`[TraktAutoSync] Imported ${totalImported} new titles`);
				}

				// Sync Trakt progress for tracked shows
				await syncTraktProgress(token.access_token);
			} catch (error) {
				console.error("[TraktAutoSync] Error:", error);
			} finally {
				syncingRef.current = false;
			}
		}

		autoSync();
	}, [loaded, importEntries]);

	return null;
}
