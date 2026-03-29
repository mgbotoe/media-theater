"use client";

import { useEffect, useState } from "react";
import {
	type CachedProgress,
	type ContinueWatchingShow,
	type ShowMeta,
	useTraktProgressContext,
} from "./trakt-progress-context";
import { updateStoredToken, useAuth } from "./use-auth";

const STALE_MS = 30 * 60 * 1000; // 30 minutes

// Re-export types for backwards compatibility
export type { CachedProgress, ContinueWatchingShow, ShowMeta };

// ── Hook: Title page (single show, fetches if stale) ──
export function useTraktProgress(tmdbShowId: string) {
	const ctx = useTraktProgressContext();
	const { token, isAuthenticated } = useAuth();
	const [loading, setLoading] = useState(false);

	const tmdbIdStr = tmdbShowId.replace(/^tv-/, "");

	const data = ctx.getProgress(tmdbIdStr);

	// Fetch if stale or missing
	useEffect(() => {
		if (!isAuthenticated || !token) return;

		if (data && Date.now() - data.cachedAt < STALE_MS) return;

		if (!data && !ctx.loaded) return;

		setLoading(true);
		const tmdbIdNum = Number(tmdbIdStr);
		if (Number.isNaN(tmdbIdNum)) {
			setLoading(false);
			return;
		}

		let cancelled = false;

		async function fetchProgress() {
			try {
				const res = await fetch(`/api/trakt/show-progress?tmdbIds=${tmdbIdStr}`, {
					headers: { Authorization: `Bearer ${token}` },
				});
				if (!res.ok || cancelled) return;

				const json = (await res.json()) as {
					results: Record<string, { progress: CachedProgress["progress"]; remaining: number }>;
					newToken?: string;
				};

				if (json.newToken) {
					updateStoredToken(json.newToken);
				}

				const entry = json.results[tmdbIdStr];
				if (entry && !cancelled) {
					const cached: CachedProgress = { ...entry, cachedAt: Date.now() };
					ctx.updateProgress(tmdbIdStr, cached);

					// Persist to Turso
					fetch("/api/sync/trakt-progress", {
						method: "POST",
						headers: {
							"Content-Type": "application/json",
							Authorization: `Bearer ${token}`,
						},
						body: JSON.stringify({
							items: [
								{
									tmdbId: Number(tmdbIdStr),
									progressData: JSON.stringify(cached.progress),
									remaining: cached.remaining,
									showMeta: null,
									cachedAt: cached.cachedAt,
									updatedAt: cached.cachedAt,
								},
							],
						}),
					}).catch(() => {});
				}
			} catch {
				// silent fail
			} finally {
				if (!cancelled) setLoading(false);
			}
		}

		fetchProgress();
		return () => {
			cancelled = true;
		};
	}, [tmdbIdStr, isAuthenticated, token, ctx.loaded]); // eslint-disable-line react-hooks/exhaustive-deps

	return {
		progress: data,
		loading,
		refresh: () => ctx.refresh(tmdbIdStr),
	};
}

// ── Hook: Badge (read-only from context) ──
export function useTraktProgressBadge(titleId: string, mediaType: string): CachedProgress | null {
	const ctx = useTraktProgressContext();

	if (mediaType !== "tv") return null;

	const tmdbIdStr = titleId.replace(/^tv-/, "");
	return ctx.getProgress(tmdbIdStr);
}

// ── Hook: Continue Watching (from context) ──
export function useContinueWatching(): {
	active: ContinueWatchingShow[];
	dormant: ContinueWatchingShow[];
	loading: boolean;
} {
	const ctx = useTraktProgressContext();
	const { token, isAuthenticated } = useAuth();
	const [metaFetched, setMetaFetched] = useState(false);

	// Fetch metadata for shows missing it
	useEffect(() => {
		if (!ctx.loaded || !isAuthenticated || !token || metaFetched) return;

		const entries = Object.entries(ctx.progressMap);
		const needsMeta = entries.filter(([, v]) => v.remaining > 0 && !v.show).map(([id]) => id);

		if (needsMeta.length === 0) {
			setMetaFetched(true);
			return;
		}

		let cancelled = false;

		async function fetchMeta() {
			try {
				const res = await fetch(
					`/api/trakt/show-progress?tmdbIds=${needsMeta.join(",")}&meta=true`,
					{ headers: { Authorization: `Bearer ${token}` } },
				);
				if (!res.ok || cancelled) return;

				const json = (await res.json()) as {
					results: Record<string, CachedProgress>;
				};

				if (json.results && !cancelled) {
					const batch: Record<string, CachedProgress> = {};
					for (const [id, entry] of Object.entries(json.results)) {
						batch[id] = { ...entry, cachedAt: Date.now() };
					}
					ctx.updateBatch(batch);
				}
			} catch {
				// silent fail
			} finally {
				if (!cancelled) setMetaFetched(true);
			}
		}

		fetchMeta();
		return () => {
			cancelled = true;
		};
	}, [ctx.loaded, isAuthenticated, token, metaFetched]); // eslint-disable-line react-hooks/exhaustive-deps

	const { active, dormant } = ctx.getContinueWatching();

	return {
		active,
		dormant,
		loading: !ctx.loaded,
	};
}
