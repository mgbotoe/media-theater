"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./use-auth";
import { useSync } from "./use-sync";

export interface WatchedEpisode {
	seasonNumber: number;
	episodeNumber: number;
	watchedAt: string;
	updatedAt: number;
	deletedAt: number | null;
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

// Cap local cache — full history lives in Turso, localStorage is just a read cache
const LOCAL_SHOW_LIMIT = 200;

function saveProgress(data: Record<string, TvProgress>) {
	const keys = Object.keys(data);
	if (keys.length > LOCAL_SHOW_LIMIT) {
		// Keep shows with most recent episode activity
		const sorted = keys.sort((a, b) => {
			const aMax = Math.max(0, ...data[a].episodes.map((e) => e.updatedAt));
			const bMax = Math.max(0, ...data[b].episodes.map((e) => e.updatedAt));
			return bMax - aMax;
		});
		const trimmed: Record<string, TvProgress> = {};
		for (const key of sorted.slice(0, LOCAL_SHOW_LIMIT)) {
			trimmed[key] = data[key];
		}
		localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
		return;
	}
	localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

interface FlatEpisode {
	showId: string;
	seasonNumber: number;
	episodeNumber: number;
	watchedAt: string;
	updatedAt: number;
	deletedAt: number | null;
}

function flattenProgress(data: Record<string, TvProgress>): FlatEpisode[] {
	return Object.values(data).flatMap((show) =>
		show.episodes.map((ep) => ({
			showId: show.showId,
			seasonNumber: ep.seasonNumber,
			episodeNumber: ep.episodeNumber,
			watchedAt: ep.watchedAt,
			updatedAt: ep.updatedAt ?? Date.now(),
			deletedAt: ep.deletedAt ?? null,
		})),
	);
}

function unflattenProgress(items: FlatEpisode[]): Record<string, TvProgress> {
	const result: Record<string, TvProgress> = {};
	for (const item of items) {
		if (!result[item.showId]) {
			result[item.showId] = { showId: item.showId, episodes: [] };
		}
		result[item.showId].episodes.push({
			seasonNumber: item.seasonNumber,
			episodeNumber: item.episodeNumber,
			watchedAt: item.watchedAt,
			updatedAt: item.updatedAt,
			deletedAt: item.deletedAt,
		});
	}
	return result;
}

function mergeFlat(local: FlatEpisode[], remote: FlatEpisode[]): FlatEpisode[] {
	const key = (e: FlatEpisode) => `${e.showId}-S${e.seasonNumber}E${e.episodeNumber}`;
	const map = new Map<string, FlatEpisode>();
	for (const item of local) map.set(key(item), item);
	for (const item of remote) {
		const k = key(item);
		const existing = map.get(k);
		if (!existing || item.updatedAt > existing.updatedAt) {
			map.set(k, item);
		}
	}
	return Array.from(map.values());
}

export function useTvProgress(showId: string) {
	const [progress, setProgress] = useState<Record<string, TvProgress>>({});
	const [loaded, setLoaded] = useState(false);
	const { token, isAuthenticated } = useAuth();

	useEffect(() => {
		const stored = loadProgress();
		if (Object.keys(stored).length > 0) setProgress(stored);
		setLoaded(true);

		// Listen for external writes (e.g., importTvProgress)
		function handleStorage(e: StorageEvent) {
			if (e.key === STORAGE_KEY) {
				const updated = loadProgress();
				setProgress(updated);
			}
		}
		window.addEventListener("storage", handleStorage);
		return () => window.removeEventListener("storage", handleStorage);
	}, []);

	const flatItems = flattenProgress(progress);

	const { syncStatus, triggerSync } = useSync<FlatEpisode>({
		endpoint: "tv-progress",
		token,
		localItems: flatItems,
		getUpdatedAt: (item) => item.updatedAt,
		mergeItems: mergeFlat,
		onMerged: (merged) => {
			const unflat = unflattenProgress(merged);
			setProgress(unflat);
			saveProgress(unflat);
		},
		enabled: isAuthenticated,
	});

	const showProgress = progress[showId];
	const activeEpisodes = (showProgress?.episodes || []).filter((e) => !e.deletedAt);

	const isEpisodeWatched = useCallback(
		(seasonNumber: number, episodeNumber: number) =>
			activeEpisodes.some(
				(e) => e.seasonNumber === seasonNumber && e.episodeNumber === episodeNumber,
			),
		[activeEpisodes],
	);

	const toggleEpisode = useCallback(
		(seasonNumber: number, episodeNumber: number) => {
			const now = Date.now();
			setProgress((prev) => {
				const current = prev[showId]?.episodes || [];
				const existing = current.find(
					(e) =>
						e.seasonNumber === seasonNumber && e.episodeNumber === episodeNumber && !e.deletedAt,
				);

				let updatedEpisodes: WatchedEpisode[];
				if (existing) {
					updatedEpisodes = current.map((e) =>
						e.seasonNumber === seasonNumber && e.episodeNumber === episodeNumber
							? { ...e, deletedAt: now, updatedAt: now }
							: e,
					);
				} else {
					updatedEpisodes = [
						...current.filter(
							(e) => !(e.seasonNumber === seasonNumber && e.episodeNumber === episodeNumber),
						),
						{
							seasonNumber,
							episodeNumber,
							watchedAt: new Date().toISOString(),
							updatedAt: now,
							deletedAt: null,
						},
					];
				}

				const newProgress = {
					...prev,
					[showId]: { showId, episodes: updatedEpisodes },
				};
				saveProgress(newProgress);
				return newProgress;
			});
			triggerSync();
		},
		[showId, triggerSync],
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
		loaded,
		syncStatus,
		watchedEpisodes: activeEpisodes,
		isEpisodeWatched,
		toggleEpisode,
		getSeasonProgress,
		getNextEpisode,
	};
}
