"use client";

import { useCallback, useEffect, useState } from "react";
import type { TraktWatchedProgress } from "@/types/trakt";
import { updateStoredToken, useAuth } from "./use-auth";

const STORAGE_KEY = "cinevault-trakt-show-progress";
const STALE_MS = 30 * 60 * 1000; // 30 minutes
const PARSE_TTL_MS = 5_000; // 5 seconds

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

// ── Module-level parsed cache (parse localStorage once, share across instances) ──
let parsed: Record<string, CachedProgress> | null = null;
let parsedAt = 0;

function getProgressMap(): Record<string, CachedProgress> {
	const now = Date.now();
	if (parsed && now - parsedAt < PARSE_TTL_MS) return parsed;

	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		parsed = raw ? (JSON.parse(raw) as Record<string, CachedProgress>) : {};
	} catch {
		localStorage.removeItem(STORAGE_KEY);
		parsed = {};
	}
	parsedAt = now;
	return parsed;
}

function invalidateParsedCache() {
	parsed = null;
	parsedAt = 0;
}

function saveProgressMap(data: Record<string, CachedProgress>) {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
	} catch {
		// QuotaExceeded — evict oldest entries
		const entries = Object.entries(data).sort(([, a], [, b]) => a.cachedAt - b.cachedAt);
		const trimmed = Object.fromEntries(entries.slice(Math.floor(entries.length / 2)));
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
		} catch {
			// give up
		}
	}
	invalidateParsedCache();
}

// ── Hook: Title page (single show, fetches if stale) ──
export function useTraktProgress(tmdbShowId: string) {
	const [data, setData] = useState<CachedProgress | null>(null);
	const [loading, setLoading] = useState(false);
	const { token, isAuthenticated } = useAuth();

	const tmdbIdNum = Number(tmdbShowId.replace(/^tv-/, ""));

	const refresh = useCallback(async () => {
		if (!token || Number.isNaN(tmdbIdNum)) return;
		setLoading(true);
		try {
			const res = await fetch(`/api/trakt/show-progress?tmdbIds=${tmdbIdNum}`, {
				headers: { Authorization: `Bearer ${token}` },
			});
			if (!res.ok) return;

			const json = (await res.json()) as {
				results: Record<string, { progress: TraktWatchedProgress; remaining: number }>;
				newToken?: string;
			};

			// Update token if refreshed — notify useAuth subscribers
			if (json.newToken) {
				updateStoredToken(json.newToken);
			}

			const entry = json.results[String(tmdbIdNum)];
			if (entry) {
				const cached: CachedProgress = { ...entry, cachedAt: Date.now() };
				const map = getProgressMap();
				map[String(tmdbIdNum)] = cached;
				saveProgressMap(map);
				setData(cached);
			}
		} catch {
			// silent fail
		} finally {
			setLoading(false);
		}
	}, [token, tmdbIdNum]);

	useEffect(() => {
		const map = getProgressMap();
		const cached = map[String(tmdbIdNum)];

		if (cached) {
			setData(cached);
			// Fetch in background if stale
			if (isAuthenticated && Date.now() - cached.cachedAt > STALE_MS) {
				refresh();
			}
		} else if (isAuthenticated) {
			refresh();
		}
	}, [tmdbIdNum, isAuthenticated, refresh]);

	return { progress: data, loading, refresh };
}

// ── Hook: Badge (read-only from cache, listens for storage events) ──
export function useTraktProgressBadge(titleId: string, mediaType: string): CachedProgress | null {
	const [data, setData] = useState<CachedProgress | null>(null);

	const tmdbIdStr = titleId.replace(/^tv-/, "");

	useEffect(() => {
		if (mediaType !== "tv") return;

		const cached = getProgressMap()[tmdbIdStr];
		if (cached) setData(cached);

		function handleStorage(e: StorageEvent) {
			if (e.key === STORAGE_KEY) {
				invalidateParsedCache();
				const updated = getProgressMap()[tmdbIdStr];
				setData(updated ?? null);
			}
		}

		window.addEventListener("storage", handleStorage);
		return () => window.removeEventListener("storage", handleStorage);
	}, [tmdbIdStr, mediaType]);

	return data;
}

// ── Hook: Continue Watching categorization (for homepage rows) ──
const ACTIVE_THRESHOLD_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export interface ContinueWatchingShow extends CachedProgress {
	tmdbId: string;
	category: "active" | "dormant" | "new-season";
}

function categorizeShows(map: Record<string, CachedProgress>): ContinueWatchingShow[] {
	const now = Date.now();
	const result: ContinueWatchingShow[] = [];

	for (const [tmdbId, entry] of Object.entries(map)) {
		if (entry.remaining <= 0) continue;

		const lastWatched = entry.progress.last_watched_at
			? new Date(entry.progress.last_watched_at).getTime()
			: 0;
		const daysSinceWatch = now - lastWatched;

		// Detect "new season" — show is returning + has new unwatched episodes
		// but user was previously caught up (completed some seasons fully)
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

export function useContinueWatching(): {
	active: ContinueWatchingShow[];
	dormant: ContinueWatchingShow[];
	loading: boolean;
} {
	const [shows, setShows] = useState<ContinueWatchingShow[]>([]);
	const [loading, setLoading] = useState(true);
	const { token, isAuthenticated } = useAuth();

	useEffect(() => {
		if (!isAuthenticated) {
			setLoading(false);
			return;
		}

		const map = getProgressMap();
		const entries = Object.entries(map);
		if (entries.length === 0) {
			setLoading(false);
			return;
		}

		// Check if we need to fetch metadata (any entry missing show data)
		const needsMeta = entries.some(([, v]) => v.remaining > 0 && !v.show);
		if (needsMeta && token) {
			const tmdbIds = entries.filter(([, v]) => v.remaining > 0 && !v.show).map(([id]) => id);

			if (tmdbIds.length > 0) {
				fetch(`/api/trakt/show-progress?tmdbIds=${tmdbIds.join(",")}&meta=true`, {
					headers: { Authorization: `Bearer ${token}` },
				})
					.then((res) => (res.ok ? res.json() : null))
					.then((json) => {
						if (!json?.results) return;
						const updated = getProgressMap();
						for (const [id, entry] of Object.entries(
							json.results as Record<string, CachedProgress>,
						)) {
							updated[id] = { ...entry, cachedAt: Date.now() };
						}
						saveProgressMap(updated);
						setShows(categorizeShows(updated));
					})
					.catch(() => setShows(categorizeShows(map)))
					.finally(() => setLoading(false));
				return;
			}
		}

		setShows(categorizeShows(map));
		setLoading(false);

		function handleStorage(e: StorageEvent) {
			if (e.key === STORAGE_KEY) {
				invalidateParsedCache();
				setShows(categorizeShows(getProgressMap()));
			}
		}
		window.addEventListener("storage", handleStorage);
		return () => window.removeEventListener("storage", handleStorage);
	}, [isAuthenticated, token]);

	return {
		active: shows.filter((s) => s.category === "active"),
		dormant: shows.filter((s) => s.category === "dormant" || s.category === "new-season"),
		loading,
	};
}
