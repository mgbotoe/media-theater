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
import type { TraktWatchedProgress } from "@/types/trakt";
import { useAuth } from "./use-auth";

export interface ShowMeta {
	title: string;
	posterPath: string | null;
	backdropPath: string | null;
	episodeRuntime: number | null;
	status: string | null;
}

export interface CachedProgress {
	progress: TraktWatchedProgress;
	remaining: number;
	cachedAt: number;
	show?: ShowMeta;
}

export interface ContinueWatchingShow extends CachedProgress {
	tmdbId: string;
	category: "active" | "dormant" | "new-season";
}

const ACTIVE_THRESHOLD_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function categorizeShows(map: Record<string, CachedProgress>): ContinueWatchingShow[] {
	const now = Date.now();
	const result: ContinueWatchingShow[] = [];

	for (const [tmdbId, entry] of Object.entries(map)) {
		// Skip completed shows and shows never watched (no episodes completed)
		if (entry.remaining <= 0 || entry.progress.completed === 0) continue;

		const lastWatched = entry.progress.last_watched_at
			? new Date(entry.progress.last_watched_at).getTime()
			: 0;
		const daysSinceWatch = now - lastWatched;

		const isReturning = entry.show?.status === "Returning Series";
		const hasCompletedSeasons = entry.progress.seasons.some(
			(s) => s.completed === s.aired && s.aired > 0,
		);
		const hasUnwatchedNewSeason = entry.progress.seasons.some(
			(s) => s.completed === 0 && s.aired > 0,
		);
		const isNewSeason = isReturning && hasCompletedSeasons && hasUnwatchedNewSeason;

		let category: "active" | "dormant" | "new-season";
		if (isNewSeason) {
			category = "new-season";
		} else if (daysSinceWatch > ACTIVE_THRESHOLD_MS) {
			category = "dormant";
		} else {
			category = "active";
		}

		result.push({ ...entry, tmdbId, category });
	}

	result.sort((a, b) => {
		const aTime = a.progress.last_watched_at ? new Date(a.progress.last_watched_at).getTime() : 0;
		const bTime = b.progress.last_watched_at ? new Date(b.progress.last_watched_at).getTime() : 0;
		return bTime - aTime;
	});

	return result;
}

interface TraktProgressContextValue {
	progressMap: Record<string, CachedProgress>;
	loaded: boolean;
	getProgress: (tmdbId: string) => CachedProgress | null;
	getCompletedShowIds: () => Set<string>;
	getContinueWatching: () => {
		active: ContinueWatchingShow[];
		dormant: ContinueWatchingShow[];
	};
	updateProgress: (tmdbId: string, entry: CachedProgress) => void;
	updateBatch: (entries: Record<string, CachedProgress>) => void;
	refresh: (tmdbId: string) => Promise<void>;
}

const TraktProgressContext = createContext<TraktProgressContextValue | null>(null);

export function TraktProgressProvider({ children }: { children: ReactNode }) {
	const [progressMap, setProgressMap] = useState<Record<string, CachedProgress>>({});
	const [loaded, setLoaded] = useState(false);
	const { token, isAuthenticated, isDemo } = useAuth();

	// Load from Turso on mount
	useEffect(() => {
		if (isDemo) {
			// Demo mode — no Trakt progress to load. Mark as loaded so UI proceeds.
			setLoaded(true);
			return;
		}
		if (!isAuthenticated || !token) {
			setLoaded(true);
			return;
		}

		let cancelled = false;

		async function load() {
			try {
				const res = await fetch("/api/sync/trakt-progress", {
					headers: { Authorization: `Bearer ${token}` },
				});
				if (!res.ok || cancelled) return;

				const { items } = (await res.json()) as {
					items: {
						tmdbId: number;
						progress: TraktWatchedProgress;
						remaining: number;
						show?: ShowMeta;
						cachedAt: number;
					}[];
				};

				const map: Record<string, CachedProgress> = {};
				for (const item of items) {
					map[String(item.tmdbId)] = {
						progress: item.progress,
						remaining: item.remaining,
						cachedAt: item.cachedAt,
						show: item.show,
					};
				}
				if (!cancelled) setProgressMap(map);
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

	const getProgress = useCallback((tmdbId: string) => progressMap[tmdbId] ?? null, [progressMap]);

	const getCompletedShowIds = useCallback(() => {
		const completed = new Set<string>();
		for (const [tmdbId, entry] of Object.entries(progressMap)) {
			if (entry.remaining === 0) {
				completed.add(`tv-${tmdbId}`);
			}
		}
		return completed;
	}, [progressMap]);

	const getContinueWatching = useCallback(() => {
		const shows = categorizeShows(progressMap);
		return {
			active: shows.filter((s) => s.category === "active" || s.category === "new-season"),
			dormant: shows.filter((s) => s.category === "dormant"),
		};
	}, [progressMap]);

	const updateProgress = useCallback((tmdbId: string, entry: CachedProgress) => {
		setProgressMap((prev) => ({ ...prev, [tmdbId]: entry }));
	}, []);

	const updateBatch = useCallback((entries: Record<string, CachedProgress>) => {
		setProgressMap((prev) => ({ ...prev, ...entries }));
	}, []);

	const refresh = useCallback(
		async (tmdbId: string) => {
			if (!token) return;
			try {
				const res = await fetch(`/api/trakt/show-progress?tmdbIds=${tmdbId}&meta=true`, {
					headers: { Authorization: `Bearer ${token}` },
				});
				if (!res.ok) return;

				const json = (await res.json()) as {
					results: Record<
						string,
						{ progress: TraktWatchedProgress; remaining: number; show?: ShowMeta }
					>;
				};

				const entry = json.results[tmdbId];
				if (entry) {
					const cached: CachedProgress = { ...entry, cachedAt: Date.now() };
					setProgressMap((prev) => ({ ...prev, [tmdbId]: cached }));

					// Persist to Turso so other devices see refreshed data
					fetch("/api/sync/trakt-progress", {
						method: "POST",
						headers: {
							"Content-Type": "application/json",
							Authorization: `Bearer ${token}`,
						},
						body: JSON.stringify({
							items: [
								{
									tmdbId: Number(tmdbId),
									progressData: JSON.stringify(cached.progress),
									remaining: cached.remaining,
									showMeta: cached.show ? JSON.stringify(cached.show) : null,
									cachedAt: cached.cachedAt,
									updatedAt: cached.cachedAt,
								},
							],
						}),
					}).catch((err) => console.error("[TraktProgress] refresh persist failed:", err));
				}
			} catch {
				// Silent fail
			}
		},
		[token],
	);

	const value = useMemo(
		() => ({
			progressMap,
			loaded,
			getProgress,
			getCompletedShowIds,
			getContinueWatching,
			updateProgress,
			updateBatch,
			refresh,
		}),
		[
			progressMap,
			loaded,
			getProgress,
			getCompletedShowIds,
			getContinueWatching,
			updateProgress,
			updateBatch,
			refresh,
		],
	);

	return <TraktProgressContext.Provider value={value}>{children}</TraktProgressContext.Provider>;
}

export function useTraktProgressContext(): TraktProgressContextValue {
	const ctx = useContext(TraktProgressContext);
	if (!ctx) {
		throw new Error("useTraktProgressContext must be used within TraktProgressProvider");
	}
	return ctx;
}
