"use client";

import { useCallback, useEffect, useState } from "react";

export interface WatchedEpisode {
	seasonNumber: number;
	episodeNumber: number;
	watchedAt: string;
}

export interface TvProgress {
	showId: string;
	episodes: WatchedEpisode[];
}

const STORAGE_KEY = "cinevault-tv-progress";

function loadProgress(): Record<string, TvProgress> {
	if (typeof window === "undefined") return {};
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		return raw ? (JSON.parse(raw) as Record<string, TvProgress>) : {};
	} catch {
		return {};
	}
}

function saveProgress(data: Record<string, TvProgress>) {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function useTvProgress(showId: string) {
	const [progress, setProgress] = useState<Record<string, TvProgress>>({});
	const [loaded, setLoaded] = useState(false);

	useEffect(() => {
		setProgress(loadProgress());
		setLoaded(true);
	}, []);

	const showProgress = progress[showId];
	const watchedEpisodes = showProgress?.episodes || [];

	const isEpisodeWatched = useCallback(
		(seasonNumber: number, episodeNumber: number) =>
			watchedEpisodes.some(
				(e) => e.seasonNumber === seasonNumber && e.episodeNumber === episodeNumber,
			),
		[watchedEpisodes],
	);

	const toggleEpisode = useCallback(
		(seasonNumber: number, episodeNumber: number) => {
			setProgress((prev) => {
				const current = prev[showId]?.episodes || [];
				const exists = current.some(
					(e) => e.seasonNumber === seasonNumber && e.episodeNumber === episodeNumber,
				);
				const updated = exists
					? current.filter(
							(e) => !(e.seasonNumber === seasonNumber && e.episodeNumber === episodeNumber),
						)
					: [...current, { seasonNumber, episodeNumber, watchedAt: new Date().toISOString() }];

				const newProgress = {
					...prev,
					[showId]: { showId, episodes: updated },
				};
				saveProgress(newProgress);
				return newProgress;
			});
		},
		[showId],
	);

	const getSeasonProgress = useCallback(
		(seasonNumber: number, totalEpisodes: number) => {
			const watched = watchedEpisodes.filter((e) => e.seasonNumber === seasonNumber).length;
			return {
				watched,
				total: totalEpisodes,
				percent: totalEpisodes > 0 ? (watched / totalEpisodes) * 100 : 0,
			};
		},
		[watchedEpisodes],
	);

	const getNextEpisode = useCallback(
		(seasons: { seasonNumber: number; episodes: { episodeNumber: number }[] }[]) => {
			for (const season of seasons) {
				for (const ep of season.episodes) {
					if (!isEpisodeWatched(season.seasonNumber, ep.episodeNumber)) {
						return { seasonNumber: season.seasonNumber, episodeNumber: ep.episodeNumber };
					}
				}
			}
			return null;
		},
		[isEpisodeWatched],
	);

	return {
		loaded,
		watchedEpisodes,
		isEpisodeWatched,
		toggleEpisode,
		getSeasonProgress,
		getNextEpisode,
	};
}
