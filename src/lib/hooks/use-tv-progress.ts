"use client";

import { useCallback } from "react";
import { useTvProgressContext } from "./tv-progress-context";

// Re-export types from context for backwards compatibility
export type { TvProgress, WatchedEpisode } from "./tv-progress-context";

export function useTvProgress(showId: string) {
	const ctx = useTvProgressContext();

	const show = ctx.getShowProgress(showId);
	const activeEpisodes = (show?.episodes || []).filter((e) => !e.deletedAt);

	const isEpisodeWatched = useCallback(
		(seasonNumber: number, episodeNumber: number) =>
			ctx.isEpisodeWatched(showId, seasonNumber, episodeNumber),
		[ctx, showId],
	);

	const toggleEpisode = useCallback(
		(seasonNumber: number, episodeNumber: number) =>
			ctx.toggleEpisode(showId, seasonNumber, episodeNumber),
		[ctx, showId],
	);

	const getSeasonProgress = useCallback(
		(seasonNumber: number, totalEpisodes: number) => {
			const watched = activeEpisodes.filter((e) => e.seasonNumber === seasonNumber).length;
			return {
				watched,
				total: totalEpisodes,
				percent: totalEpisodes > 0 ? (watched / totalEpisodes) * 100 : 0,
			};
		},
		[activeEpisodes],
	);

	const getNextEpisode = useCallback(
		(
			seasons: {
				seasonNumber: number;
				episodes: { episodeNumber: number }[];
			}[],
		) => {
			for (const season of seasons) {
				for (const ep of season.episodes) {
					if (!isEpisodeWatched(season.seasonNumber, ep.episodeNumber)) {
						return {
							seasonNumber: season.seasonNumber,
							episodeNumber: ep.episodeNumber,
						};
					}
				}
			}
			return null;
		},
		[isEpisodeWatched],
	);

	return {
		loaded: ctx.loaded,
		syncStatus: "idle" as "idle" | "syncing",
		watchedEpisodes: activeEpisodes,
		isEpisodeWatched,
		toggleEpisode,
		getSeasonProgress,
		getNextEpisode,
	};
}
