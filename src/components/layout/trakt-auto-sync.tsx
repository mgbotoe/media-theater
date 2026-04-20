"use client";

import { useEffect, useRef } from "react";
import {
	type CachedProgress,
	type ShowMeta,
	useTraktProgressContext,
} from "@/lib/hooks/trakt-progress-context";
import { useTvProgressContext } from "@/lib/hooks/tv-progress-context";
import { updateStoredToken, useAuth } from "@/lib/hooks/use-auth";
import { useDiary } from "@/lib/hooks/use-diary";
import { convertTraktWithFallback } from "@/lib/trakt-converter";
import { slugify } from "@/lib/utils";
import type { TraktHistoryItem, TraktNextEpisode, TraktSeasonProgress } from "@/types/trakt";

const LAST_SYNC_KEY = "cinevault-trakt-last-sync";
const LAST_RATING_SYNC_KEY = "cinevault-trakt-last-rating-sync";
const MIN_SYNC_INTERVAL = 15 * 60 * 1000; // 15 minutes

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

export function TraktAutoSync() {
	const { importEntries, loaded } = useDiary();
	const tvProgressCtx = useTvProgressContext();
	const traktProgressCtx = useTraktProgressContext();
	const { token: authToken, isDemo } = useAuth();
	const syncingRef = useRef(false);

	useEffect(() => {
		if (isDemo) return; // demo mode — no Trakt writes
		if (!loaded || syncingRef.current || !authToken) return;

		// Previously dev-skipped to avoid "token conflicts with production". Revisited
		// 2026-04-19 — single user (Dina), dev + prod share the same Turso + Trakt
		// token. Skipping in dev meant completed-shows / continue-watching / BYW TV
		// signal all went stale when testing locally. Re-enabled in all envs.

		// Check if enough time has passed since last sync
		const lastSync = localStorage.getItem(LAST_SYNC_KEY);
		const lastSyncTime = lastSync ? Number(lastSync) : 0;
		const now = Date.now();
		if (now - lastSyncTime < MIN_SYNC_INTERVAL) return;

		syncingRef.current = true;
		// Capture token for stable async use (avoids stale closure from re-renders)
		const accessToken = authToken;

		async function autoSync() {
			try {
				// Smart sync: check if Trakt has new activity since last sync
				if (lastSyncTime > 0) {
					try {
						const actRes = await fetch("/api/trakt/last-activities", {
							headers: { Authorization: `Bearer ${accessToken}` },
						});
						if (actRes.ok) {
							const { activities } = (await actRes.json()) as {
								activities: { all: string };
							};
							const lastTraktActivity = new Date(activities.all).getTime();
							if (lastTraktActivity <= lastSyncTime) {
								console.log("[TraktAutoSync] No new Trakt activity — skipping sync");
								localStorage.setItem(LAST_SYNC_KEY, String(Date.now()));
								return;
							}
						}
					} catch {
						// If last-activities fails, proceed with normal sync
					}
				}

				const startAt = lastSyncTime > 0 ? new Date(lastSyncTime).toISOString() : undefined;

				let page = 1;
				let totalPages = 1;
				let totalImported = 0;
				const allIdMappings: { tmdbId: number; traktId: number }[] = [];
				const allEpisodes: {
					showId: string;
					seasonNumber: number;
					episodeNumber: number;
					watchedAt: string;
				}[] = [];

				while (page <= totalPages) {
					const res = await fetch("/api/trakt/history", {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							accessToken,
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

					allIdMappings.push(...collectIdMappings(data.items));

					// Import diary entries (with IMDB→TMDB fallback)
					const { entries: batch, resolvedImdbMap } = await convertTraktWithFallback(data.items);
					if (batch.length > 0) {
						await importEntries(batch);
						totalImported += batch.length;
					}

					// Accumulate TV episode progress (single batch import after loop)
					for (const item of data.items) {
						if (item.type !== "episode" || !item.episode) continue;
						const tmdbId =
							item.show?.ids.tmdb ??
							(item.show?.ids.imdb ? resolvedImdbMap.get(item.show.ids.imdb) : undefined);
						if (!tmdbId) continue;
						allEpisodes.push({
							showId: slugify("tv", tmdbId),
							seasonNumber: item.episode.season,
							episodeNumber: item.episode.number,
							watchedAt: item.watched_at,
						});
					}

					page++;
				}

				// Single batch import for all episodes (avoids N context re-renders)
				if (allEpisodes.length > 0) {
					tvProgressCtx.importBatch(allEpisodes);
				}

				// Save ID mappings to server
				if (allIdMappings.length > 0) {
					fetch("/api/trakt/id-map", {
						method: "POST",
						headers: {
							"Content-Type": "application/json",
							Authorization: `Bearer ${accessToken}`,
						},
						body: JSON.stringify({ mappings: allIdMappings }),
					}).catch(() => {});
				}

				localStorage.setItem(LAST_SYNC_KEY, String(Date.now()));

				if (totalImported > 0) {
					console.log(`[TraktAutoSync] Imported ${totalImported} new titles`);
				}

				// Sync Trakt progress for tracked shows
				await syncTraktProgress(accessToken);

				// Push unsynced CineVault entries to Trakt
				await pushUnsyncedToTrakt(accessToken);

				// Pull Trakt ratings (incremental — only since last rating sync)
				await pullTraktRatings(accessToken);

				// Sync Trakt watchlist and collection (fire-and-forget, non-blocking)
				syncTraktWatchlist(accessToken);
				syncTraktCollection(accessToken);
			} catch (error) {
				console.error("[TraktAutoSync] Error:", error);
			} finally {
				syncingRef.current = false;
			}
		}

		/** Fetch Trakt progress for all tracked TV shows and save to Turso. */
		async function syncTraktProgress(accessToken: string) {
			try {
				const tvShowRes = await fetch("/api/sync/diary?tv-shows=true", {
					headers: { Authorization: `Bearer ${accessToken}` },
				});
				if (!tvShowRes.ok) return;

				const { ids: showTitleIds } = (await tvShowRes.json()) as { ids: string[] };
				const tmdbIds = showTitleIds
					.map((id) => Number(id.replace(/^tv-/, "")))
					.filter((n) => !Number.isNaN(n) && n > 0);
				if (tmdbIds.length === 0) return;

				const CHUNK_SIZE = 50;
				const allResults: Record<string, { progress: unknown; remaining: number; show?: unknown }> =
					{};

				for (let i = 0; i < tmdbIds.length; i += CHUNK_SIZE) {
					const chunk = tmdbIds.slice(i, i + CHUNK_SIZE);
					try {
						const res = await fetch(
							`/api/trakt/show-progress?tmdbIds=${chunk.join(",")}&meta=true`,
							{ headers: { Authorization: `Bearer ${accessToken}` } },
						);
						if (!res.ok) continue;

						const data = (await res.json()) as {
							results: Record<string, { progress: unknown; remaining: number; show?: unknown }>;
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

				// Build context update and Turso push items
				const now = Date.now();
				const contextBatch: Record<string, CachedProgress> = {};
				const tursoItems: {
					tmdbId: number;
					progressData: string;
					remaining: number;
					showMeta: string | null;
					cachedAt: number;
					updatedAt: number;
				}[] = [];

				for (const [tmdbId, entry] of Object.entries(allResults)) {
					const progress = entry.progress as {
						aired: number;
						completed: number;
						last_watched_at: string | null;
						next_episode: TraktNextEpisode | null;
						seasons: TraktSeasonProgress[];
					};

					const trimmedProgress = {
						aired: progress.aired,
						completed: progress.completed,
						last_watched_at: progress.last_watched_at,
						next_episode: progress.next_episode,
						seasons: progress.seasons.map((s) => ({
							number: s.number,
							title: s.title,
							aired: s.aired,
							completed: s.completed,
						})),
					};

					const showMeta = entry.show as ShowMeta | undefined;

					contextBatch[tmdbId] = {
						progress: trimmedProgress,
						remaining: entry.remaining,
						cachedAt: now,
						...(showMeta ? { show: showMeta } : {}),
					};

					tursoItems.push({
						tmdbId: Number(tmdbId),
						progressData: JSON.stringify(trimmedProgress),
						remaining: entry.remaining,
						showMeta: showMeta ? JSON.stringify(showMeta) : null,
						cachedAt: now,
						updatedAt: now,
					});
				}

				// Update context
				traktProgressCtx.updateBatch(contextBatch);

				// Push to Turso (use accessToken param, not closure-captured authToken)
				if (tursoItems.length > 0) {
					fetch("/api/sync/trakt-progress", {
						method: "POST",
						headers: {
							"Content-Type": "application/json",
							Authorization: `Bearer ${accessToken}`,
						},
						body: JSON.stringify({ items: tursoItems }),
					}).catch(() => {});
				}
			} catch (err) {
				console.error("[TraktSync] syncTraktProgress error:", err);
			}
		}

		/** Push unsynced CineVault-origin entries to Trakt. */
		async function pushUnsyncedToTrakt(accessToken: string) {
			try {
				const res = await fetch("/api/sync/trakt-push", {
					method: "POST",
					headers: { Authorization: `Bearer ${accessToken}` },
				});
				if (!res.ok) return;
				const data = (await res.json()) as { pushed: number };
				if (data.pushed > 0) {
					console.log(`[TraktAutoSync] Pushed ${data.pushed} entries to Trakt`);
				}
			} catch (err) {
				console.error("[TraktAutoSync] trakt-push error:", err);
			}
		}

		/** Pull Trakt ratings into diary entries with empty ratings (incremental). */
		async function pullTraktRatings(accessToken: string) {
			try {
				// Use last rating sync time for incremental pull
				const lastRatingSync = localStorage.getItem(LAST_RATING_SYNC_KEY);
				const startDate =
					lastRatingSync && Number(lastRatingSync) > 0
						? new Date(Number(lastRatingSync)).toISOString()
						: undefined;

				const res = await fetch("/api/sync/trakt-ratings", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${accessToken}`,
					},
					body: JSON.stringify({ startDate }),
				});
				if (!res.ok) return;
				const data = (await res.json()) as { updated: number };

				// Track last rating sync time
				localStorage.setItem(LAST_RATING_SYNC_KEY, String(Date.now()));

				if (data.updated > 0) {
					console.log(`[TraktAutoSync] Pulled ${data.updated} ratings from Trakt`);
				}
			} catch (err) {
				console.error("[TraktAutoSync] trakt-ratings error:", err);
			}
		}

		/** Sync Trakt watchlist to Turso (fire-and-forget). */
		function syncTraktWatchlist(accessToken: string) {
			fetch("/api/sync/trakt-watchlist", {
				method: "POST",
				headers: { Authorization: `Bearer ${accessToken}` },
			})
				.then(async (res) => {
					if (!res.ok) return;
					const data = (await res.json()) as { synced: number; removed: number };
					if (data.synced > 0) {
						console.log(
							`[TraktAutoSync] Watchlist: ${data.synced} items synced, ${data.removed} removed`,
						);
					}
				})
				.catch((err) => console.error("[TraktAutoSync] watchlist error:", err));
		}

		/** Sync Trakt collection to Turso (fire-and-forget). */
		function syncTraktCollection(accessToken: string) {
			fetch("/api/sync/trakt-collection", {
				method: "POST",
				headers: { Authorization: `Bearer ${accessToken}` },
			})
				.then(async (res) => {
					if (!res.ok) return;
					const data = (await res.json()) as { synced: number };
					if (data.synced > 0) {
						console.log(`[TraktAutoSync] Collection: ${data.synced} items synced`);
					}
				})
				.catch((err) => console.error("[TraktAutoSync] collection error:", err));
		}

		autoSync().catch((err) => {
			console.error("[TraktAutoSync] Uncaught error:", err);
			syncingRef.current = false;
		});
	}, [loaded, importEntries, tvProgressCtx, traktProgressCtx, authToken]);

	return null;
}
