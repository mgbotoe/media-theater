"use client";

import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import { useAuth } from "./use-auth";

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

export interface FlatEpisode {
	showId: string;
	seasonNumber: number;
	episodeNumber: number;
	watchedAt: string;
	updatedAt: number;
	deletedAt: number | null;
}

export function unflattenProgress(items: FlatEpisode[]): Record<string, TvProgress> {
	const result: Record<string, TvProgress> = {};
	for (const item of items) {
		if (!result[item.showId]) {
			result[item.showId] = { showId: item.showId, episodes: [] };
		}
		const show = result[item.showId];
		const episode: WatchedEpisode = {
			seasonNumber: item.seasonNumber,
			episodeNumber: item.episodeNumber,
			watchedAt: item.watchedAt,
			updatedAt: item.updatedAt,
			deletedAt: item.deletedAt,
		};
		// Dedup: keep latest version by updatedAt for same season+episode
		const existingIdx = show.episodes.findIndex(
			(e) => e.seasonNumber === item.seasonNumber && e.episodeNumber === item.episodeNumber,
		);
		if (existingIdx >= 0) {
			if (item.updatedAt >= show.episodes[existingIdx].updatedAt) {
				show.episodes[existingIdx] = episode;
			}
		} else {
			show.episodes.push(episode);
		}
	}
	return result;
}

interface TvProgressContextValue {
	progressData: Record<string, TvProgress>;
	loaded: boolean;
	getShowProgress: (showId: string) => TvProgress | null;
	isEpisodeWatched: (showId: string, season: number, episode: number) => boolean;
	toggleEpisode: (showId: string, season: number, episode: number) => void;
	importBatch: (
		episodes: {
			showId: string;
			seasonNumber: number;
			episodeNumber: number;
			watchedAt: string;
		}[],
	) => void;
	getEpisodeCount: (showId: string) => number;
}

const TvProgressContext = createContext<TvProgressContextValue | null>(null);

export function TvProgressProvider({ children }: { children: ReactNode }) {
	const [progressData, setProgressData] = useState<Record<string, TvProgress>>({});
	const [loaded, setLoaded] = useState(false);
	const { token, isAuthenticated, isDemo } = useAuth();

	// Demo mode: load from snapshot JSON instead of Turso
	useEffect(() => {
		if (!isDemo) return;
		let cancelled = false;
		(async () => {
			const { loadDemoSnapshot } = await import("@/lib/demo");
			const snapshot = await loadDemoSnapshot();
			if (cancelled) return;
			const flat = Array.isArray(snapshot.tvProgress)
				? (snapshot.tvProgress as FlatEpisode[])
				: [];
			setProgressData(unflattenProgress(flat));
			setLoaded(true);
		})();
		return () => {
			cancelled = true;
		};
	}, [isDemo]);

	// Load from Turso on mount
	useEffect(() => {
		if (isDemo) return;
		if (!isAuthenticated || !token) {
			setLoaded(true);
			return;
		}

		let cancelled = false;

		async function load() {
			try {
				const res = await fetch("/api/sync/tv-progress?since=0", {
					headers: { Authorization: `Bearer ${token}` },
				});
				if (!res.ok || cancelled) return;

				const { items } = (await res.json()) as {
					items: {
						showId: string;
						season: number;
						episode: number;
						watchedAt: string;
						updatedAt: number;
						deletedAt: number | null;
					}[];
				};

				const flat: FlatEpisode[] = items.map((item) => ({
					showId: item.showId,
					seasonNumber: item.season,
					episodeNumber: item.episode,
					watchedAt: item.watchedAt,
					updatedAt: item.updatedAt,
					deletedAt: item.deletedAt,
				}));

				if (!cancelled) setProgressData(unflattenProgress(flat));
			} catch {
				// Silent fail
			} finally {
				if (!cancelled) setLoaded(true);
			}
		}

		load();
		return () => {
			cancelled = true;
		};
	}, [isAuthenticated, token]);

	const getShowProgress = useCallback(
		(showId: string) => progressData[showId] ?? null,
		[progressData],
	);

	const isEpisodeWatched = useCallback(
		(showId: string, season: number, episode: number) => {
			const show = progressData[showId];
			if (!show) return false;
			return show.episodes.some(
				(e) => e.seasonNumber === season && e.episodeNumber === episode && !e.deletedAt,
			);
		},
		[progressData],
	);

	const toggleEpisode = useCallback(
		(showId: string, seasonNumber: number, episodeNumber: number) => {
			const now = Date.now();
			let pushItem:
				| {
						showId: string;
						season: number;
						episode: number;
						watchedAt: string;
						updatedAt: number;
						deletedAt: number | null;
				  }
				| undefined;

			// Capture push payload from current state inside the updater (avoids stale closure)
			setProgressData((prev) => {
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
					pushItem = {
						showId,
						season: seasonNumber,
						episode: episodeNumber,
						watchedAt: existing.watchedAt,
						updatedAt: now,
						deletedAt: now,
					};
				} else {
					const watchedAt = new Date().toISOString();
					updatedEpisodes = [
						...current.filter(
							(e) => !(e.seasonNumber === seasonNumber && e.episodeNumber === episodeNumber),
						),
						{ seasonNumber, episodeNumber, watchedAt, updatedAt: now, deletedAt: null },
					];
					pushItem = {
						showId,
						season: seasonNumber,
						episode: episodeNumber,
						watchedAt,
						updatedAt: now,
						deletedAt: null,
					};
				}

				return {
					...prev,
					[showId]: { showId, episodes: updatedEpisodes },
				};
			});

			// Push captured payload to Turso (outside updater)
			if (token && pushItem) {
				fetch("/api/sync/tv-progress", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${token}`,
					},
					body: JSON.stringify({ items: [pushItem] }),
				}).catch((err) => console.error("[TvProgress] toggle push failed:", err));
			}
		},
		[token],
	);

	const importBatch = useCallback(
		(
			episodes: {
				showId: string;
				seasonNumber: number;
				episodeNumber: number;
				watchedAt: string;
			}[],
		) => {
			if (episodes.length === 0) return;
			const now = Date.now();
			let pushItems: FlatEpisode[] = [];

			// Compute state update (no side effects inside updater)
			setProgressData((prev) => {
				const next = { ...prev };
				const newItems: FlatEpisode[] = [];

				for (const ep of episodes) {
					if (!next[ep.showId]) {
						next[ep.showId] = { showId: ep.showId, episodes: [] };
					}

					const show = next[ep.showId];
					const alreadyActive = show.episodes.some(
						(e) =>
							e.seasonNumber === ep.seasonNumber &&
							e.episodeNumber === ep.episodeNumber &&
							!e.deletedAt,
					);

					if (!alreadyActive) {
						// Check for soft-deleted version to reactivate
						const deletedIdx = show.episodes.findIndex(
							(e) =>
								e.seasonNumber === ep.seasonNumber &&
								e.episodeNumber === ep.episodeNumber &&
								e.deletedAt,
						);

						const newEp: WatchedEpisode = {
							seasonNumber: ep.seasonNumber,
							episodeNumber: ep.episodeNumber,
							watchedAt: ep.watchedAt,
							updatedAt: now,
							deletedAt: null,
						};

						if (deletedIdx >= 0) {
							// Reactivate soft-deleted episode
							show.episodes = show.episodes.map((e, i) => (i === deletedIdx ? newEp : e));
						} else {
							show.episodes = [...show.episodes, newEp];
						}

						newItems.push({ showId: ep.showId, ...newEp });
					}
				}

				pushItems = newItems;
				return next;
			});

			// Push outside updater to avoid StrictMode double-fire
			if (pushItems.length > 0 && token) {
				const items = pushItems.map((p) => ({
					showId: p.showId,
					season: p.seasonNumber,
					episode: p.episodeNumber,
					watchedAt: p.watchedAt,
					updatedAt: p.updatedAt,
					deletedAt: p.deletedAt,
				}));

				fetch("/api/sync/tv-progress", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${token}`,
					},
					body: JSON.stringify({ items }),
				}).catch((err) => console.error("[TvProgress] import push failed:", err));
			}
		},
		[token],
	);

	const getEpisodeCount = useCallback(
		(showId: string) => {
			const show = progressData[showId];
			if (!show) return 0;
			return show.episodes.filter((e) => !e.deletedAt).length;
		},
		[progressData],
	);

	const value = useMemo(
		() => ({
			progressData,
			loaded,
			getShowProgress,
			isEpisodeWatched,
			toggleEpisode,
			importBatch,
			getEpisodeCount,
		}),
		[
			progressData,
			loaded,
			getShowProgress,
			isEpisodeWatched,
			toggleEpisode,
			importBatch,
			getEpisodeCount,
		],
	);

	return <TvProgressContext.Provider value={value}>{children}</TvProgressContext.Provider>;
}

export function useTvProgressContext(): TvProgressContextValue {
	const ctx = useContext(TvProgressContext);
	if (!ctx) {
		throw new Error("useTvProgressContext must be used within TvProgressProvider");
	}
	return ctx;
}
