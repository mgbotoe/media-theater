"use client";

import { useEffect, useRef } from "react";
import { importTvProgress } from "@/lib/hooks/tv-progress-import";
import { useDiary } from "@/lib/hooks/use-diary";
import { DEFAULT_IMPORT_RATING } from "@/lib/ratings";
import { slugify } from "@/lib/utils";
import type { TraktHistoryItem, TraktOAuthToken } from "@/types/trakt";

const TOKEN_KEY = "cinevault-trakt-token";
const LAST_SYNC_KEY = "cinevault-trakt-last-sync";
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

				localStorage.setItem(LAST_SYNC_KEY, String(Date.now()));

				if (totalImported > 0) {
					console.log(`[TraktAutoSync] Imported ${totalImported} new titles`);
				}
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
