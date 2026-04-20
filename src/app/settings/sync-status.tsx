"use client";

import { Check, Cloud, Database, RefreshCw, Sparkles, User } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	type CachedProgress,
	type ShowMeta,
	useTraktProgressContext,
} from "@/lib/hooks/trakt-progress-context";
import { updateStoredToken, useAuth } from "@/lib/hooks/use-auth";
import { useDiary } from "@/lib/hooks/use-diary";
import { DEFAULT_IMPORT_RATING } from "@/lib/ratings";
import type { TraktNextEpisode } from "@/types/trakt";

const LAST_SYNC_KEY = "cinevault-trakt-last-sync";
// Manual "Refresh Trakt Progress" writes its own key — it only pulls show-progress,
// not the full sync pipeline (history/ratings/watchlist/collection). Sharing the
// auto-sync key would silently defer the next full auto-sync by 15min.
// See trakt-auto-sync.tsx for the full-sync timer.
const LAST_PROGRESS_REFRESH_KEY = "cinevault-trakt-last-progress-refresh";

function formatRelativeTime(ms: number): string {
	const diff = Date.now() - ms;
	const sec = Math.floor(diff / 1000);
	if (sec < 60) return "just now";
	const min = Math.floor(sec / 60);
	if (min < 60) return `${min} min ago`;
	const hr = Math.floor(min / 60);
	if (hr < 24) return `${hr}h ago`;
	const day = Math.floor(hr / 24);
	if (day < 7) return `${day}d ago`;
	return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

interface TursoCounts {
	diary: number;
	tvProgress: number | null;
	traktProgress: number | null;
	watchlist: number | null;
	collection: number | null;
}

export function SyncStatus() {
	const { isAuthenticated, username, token, logout } = useAuth();
	const { entries, loaded } = useDiary();
	const traktProgressCtx = useTraktProgressContext();
	const [counts, setCounts] = useState<TursoCounts | null>(null);
	const [checking, setChecking] = useState(false);
	const [clearingRatings, setClearingRatings] = useState(false);
	const [ratingsCleared, setRatingsCleared] = useState(false);
	const [refreshingProgress, setRefreshingProgress] = useState(false);
	const [progressRefreshMsg, setProgressRefreshMsg] = useState<string | null>(null);
	const [lastSyncMs, setLastSyncMs] = useState<number | null>(null);
	const [mounted, setMounted] = useState(false);
	useEffect(() => {
		setMounted(true);
		const full = Number(localStorage.getItem(LAST_SYNC_KEY) ?? 0);
		const progress = Number(localStorage.getItem(LAST_PROGRESS_REFRESH_KEY) ?? 0);
		const latest = Math.max(full, progress);
		setLastSyncMs(latest > 0 ? latest : null);
	}, []);

	const fetchCounts = useCallback(async () => {
		if (!token) return;
		setChecking(true);
		try {
			const headers = { Authorization: `Bearer ${token}` };
			const [diaryRes, tvRes, traktRes, watchlistRes, collectionRes] = await Promise.all([
				fetch("/api/sync/diary?count=true", { headers }),
				fetch("/api/sync/tv-progress?since=0", { headers }),
				fetch("/api/sync/trakt-progress", { headers }),
				fetch("/api/sync/trakt-watchlist", { headers }),
				fetch("/api/sync/trakt-collection", { headers }),
			]);

			const diaryCount = diaryRes.ok ? ((await diaryRes.json()) as { count: number }).count : 0;
			const tvCount = tvRes.ok ? ((await tvRes.json()) as { items: unknown[] }).items.length : null;
			const traktCount = traktRes.ok
				? ((await traktRes.json()) as { items: unknown[] }).items.length
				: null;
			const watchlistCount = watchlistRes.ok
				? ((await watchlistRes.json()) as { items: unknown[] }).items.length
				: null;
			const collectionCount = collectionRes.ok
				? ((await collectionRes.json()) as { items: unknown[] }).items.length
				: null;

			setCounts({
				diary: diaryCount,
				tvProgress: tvCount,
				traktProgress: traktCount,
				watchlist: watchlistCount,
				collection: collectionCount,
			});
		} catch {
			// Silent fail
		} finally {
			setChecking(false);
		}
	}, [token]);

	useEffect(() => {
		if (isAuthenticated) fetchCounts();
	}, [isAuthenticated, fetchCounts]);

	const defaultRatingCount = entries.filter(
		(e) => e.source === "trakt" && e.rating === DEFAULT_IMPORT_RATING,
	).length;

	/**
	 * Manually refresh Trakt show progress (completed-shows + continue-watching).
	 * Mirrors the syncTraktProgress flow inside TraktAutoSync but is user-triggered.
	 * Needed because the auto-sync is gated by MIN_SYNC_INTERVAL + on-mount timing;
	 * this gives you an explicit "pull latest from Trakt now" override for both
	 * dev and production.
	 */
	async function refreshTraktProgress() {
		if (!token) return;
		setRefreshingProgress(true);
		setProgressRefreshMsg(null);
		try {
			const accessToken = token;

			// 1. Get tracked TV show IDs
			const tvShowRes = await fetch("/api/sync/diary?tv-shows=true", {
				headers: { Authorization: `Bearer ${accessToken}` },
			});
			if (!tvShowRes.ok) throw new Error("Could not fetch tracked shows");
			const { ids: showTitleIds } = (await tvShowRes.json()) as { ids: string[] };
			const tmdbIds = showTitleIds
				.map((id) => Number(id.replace(/^tv-/, "")))
				.filter((n) => !Number.isNaN(n) && n > 0);
			if (tmdbIds.length === 0) {
				setProgressRefreshMsg("No tracked shows to refresh.");
				return;
			}

			// 2. Chunked show-progress fetch (50 at a time to respect rate limits)
			const CHUNK_SIZE = 50;
			const allResults: Record<string, { progress: unknown; remaining: number; show?: unknown }> =
				{};
			for (let i = 0; i < tmdbIds.length; i += CHUNK_SIZE) {
				const chunk = tmdbIds.slice(i, i + CHUNK_SIZE);
				const res = await fetch(`/api/trakt/show-progress?tmdbIds=${chunk.join(",")}&meta=true`, {
					headers: { Authorization: `Bearer ${accessToken}` },
				});
				if (!res.ok) continue;
				const data = (await res.json()) as {
					results: Record<string, { progress: unknown; remaining: number; show?: unknown }>;
					newToken?: string;
				};
				if (data.newToken) updateStoredToken(data.newToken);
				Object.assign(allResults, data.results);
			}

			if (Object.keys(allResults).length === 0) {
				setProgressRefreshMsg("Trakt returned no progress data.");
				return;
			}

			// 3. Build context + Turso payloads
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
					seasons: { number: number; title?: string; aired: number; completed: number }[];
				};
				const trimmedProgress = {
					aired: progress.aired,
					completed: progress.completed,
					last_watched_at: progress.last_watched_at,
					next_episode: progress.next_episode,
					seasons: progress.seasons.map((s) => ({
						number: s.number,
						title: s.title ?? "",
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

			// 4. Update client context
			traktProgressCtx.updateBatch(contextBatch);

			// 5. Push to Turso
			if (tursoItems.length > 0) {
				await fetch("/api/sync/trakt-progress", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${accessToken}`,
					},
					body: JSON.stringify({ items: tursoItems }),
				});
			}

			// 6. Update progress-refresh timestamp (NOT the full-sync key — this only
			// pulled show-progress, so the auto-sync gate should stay armed for the
			// next full sync cycle). Display still advances because it reads max(keys).
			localStorage.setItem(LAST_PROGRESS_REFRESH_KEY, String(now));
			setLastSyncMs(now);
			setProgressRefreshMsg(`Refreshed ${Object.keys(allResults).length} shows.`);
			// Auto-refresh counts to reflect new data
			void fetchCounts();
		} catch (err) {
			console.error("[RefreshTraktProgress]", err);
			setProgressRefreshMsg("Refresh failed. Try again.");
		} finally {
			setRefreshingProgress(false);
		}
	}

	async function clearDefaultRatings() {
		setClearingRatings(true);
		try {
			if (defaultRatingCount === 0) {
				setRatingsCleared(true);
			}
			// Feature not yet implemented — button is disabled when count > 0
		} catch (err) {
			console.error("[ClearDefaultRatings] error:", err);
		} finally {
			setClearingRatings(false);
		}
	}

	if (!mounted || !isAuthenticated) return null;

	return (
		<section className="border border-rule bg-panel p-5 md:p-6">
			<div className="mb-4">
				<div className="eyebrow mb-1">
					<span className="num">/03/</span> SYNC
				</div>
				<h2 className="flex items-center gap-2 font-serif text-2xl font-medium text-ink">
					<Cloud className="h-5 w-5 text-ink-dim" />
					Cross-Device Sync
				</h2>
			</div>
			<div className="space-y-3">
				<div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-dim">
					<span className="flex items-center gap-2">
						<User className="h-4 w-4" />
						Connected as <strong className="text-ink">{username}</strong>
					</span>
					{lastSyncMs !== null && (
						<span className="font-mono text-[10px] tracking-[0.18em] text-ink-faint uppercase">
							Trakt synced · {formatRelativeTime(lastSyncMs)}
						</span>
					)}
				</div>

				{/* Turso data summary */}
				<div className="space-y-1.5 border border-rule bg-panel-2 px-4 py-3 text-xs">
					<div className="flex items-center gap-2 pb-1 text-ink-faint">
						<Database className="h-3 w-3" />
						<span className="font-mono uppercase tracking-[0.14em]">Turso (source of truth)</span>
					</div>
					<div className="flex justify-between text-ink-dim">
						<span>Diary entries</span>
						<span className="font-serif font-medium text-ink">
							{counts ? counts.diary.toLocaleString() : "\u2014"}
						</span>
					</div>
					<div className="flex justify-between text-ink-dim">
						<span>TV episode records</span>
						<span className="font-serif font-medium text-ink">
							{counts?.tvProgress != null ? counts.tvProgress.toLocaleString() : "\u2014"}
						</span>
					</div>
					<div className="flex justify-between text-ink-dim">
						<span>Trakt show progress</span>
						<span className="font-serif font-medium text-ink">
							{counts?.traktProgress != null ? counts.traktProgress.toLocaleString() : "\u2014"}
						</span>
					</div>
					<div className="flex justify-between text-ink-dim">
						<span>Trakt watchlist</span>
						<span className="font-serif font-medium text-ink">
							{counts?.watchlist != null ? counts.watchlist.toLocaleString() : "\u2014"}
						</span>
					</div>
					<div className="flex justify-between text-ink-dim">
						<span>Trakt collection</span>
						<span className="font-serif font-medium text-ink">
							{counts?.collection != null ? counts.collection.toLocaleString() : "\u2014"}
						</span>
					</div>
				</div>

				{/* Fix default ratings */}
				{!ratingsCleared && (
					<div className="border border-rule bg-panel px-4 py-3">
						<p className="text-xs text-ink-dim">
							Trakt imports were given a default &quot;&#x1F60A; Enjoyed it&quot; rating. Clear
							these so your actual Trakt ratings can sync.
						</p>
						{loaded && defaultRatingCount > 0 ? (
							<p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-brand-ink">
								Coming soon &mdash; {defaultRatingCount} entries with default ratings found
							</p>
						) : (
							<Button
								variant="ghost"
								size="sm"
								className="mt-2"
								onClick={clearDefaultRatings}
								disabled={!loaded || clearingRatings}
							>
								<Sparkles className={`h-3.5 w-3.5 ${clearingRatings ? "animate-spin" : ""}`} />
								{!loaded ? "Loading..." : clearingRatings ? "Clearing..." : "Fix Trakt Ratings"}
							</Button>
						)}
					</div>
				)}
				{ratingsCleared && (
					<div className="flex items-center gap-2 border border-rule bg-panel px-4 py-3 text-xs text-brand-ink">
						<Check className="h-3.5 w-3.5" />
						<span className="font-mono uppercase tracking-[0.14em]">
							Default ratings cleared. Trakt ratings will sync on next app load.
						</span>
					</div>
				)}

				{progressRefreshMsg && (
					<div className="flex items-center gap-2 border border-rule bg-panel px-4 py-2 font-mono text-[11px] tracking-[0.14em] text-brand-ink uppercase">
						<Check className="h-3.5 w-3.5" />
						{progressRefreshMsg}
					</div>
				)}

				{/* Action buttons */}
				<div className="flex flex-wrap gap-2">
					<Button variant="live" size="sm" onClick={fetchCounts} disabled={checking}>
						<RefreshCw className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`} />
						{checking ? "Checking..." : "Refresh Counts"}
					</Button>
					<Button
						variant="live"
						size="sm"
						onClick={refreshTraktProgress}
						disabled={refreshingProgress}
					>
						<RefreshCw className={`h-3.5 w-3.5 ${refreshingProgress ? "animate-spin" : ""}`} />
						{refreshingProgress ? "Pulling..." : "Refresh Trakt Progress"}
					</Button>
					<Button variant="danger-ghost" size="sm" onClick={logout}>
						Disconnect
					</Button>
				</div>
			</div>
		</section>
	);
}
