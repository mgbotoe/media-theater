"use client";

import { Check, Cloud, Database, RefreshCw, Sparkles, User } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/hooks/use-auth";
import { useDiary } from "@/lib/hooks/use-diary";
import { DEFAULT_IMPORT_RATING } from "@/lib/ratings";

interface TursoCounts {
	diary: number;
	tvProgress: number | null;
	traktProgress: number | null;
}

export function SyncStatus() {
	const { isAuthenticated, username, token, logout } = useAuth();
	const { entries, updateEntry } = useDiary();
	const [counts, setCounts] = useState<TursoCounts | null>(null);
	const [checking, setChecking] = useState(false);
	const [clearingRatings, setClearingRatings] = useState(false);
	const [ratingsCleared, setRatingsCleared] = useState(false);

	const fetchCounts = useCallback(async () => {
		if (!token) return;
		setChecking(true);
		try {
			const [diaryRes, tvRes, traktRes] = await Promise.all([
				fetch("/api/sync/diary?count=true", {
					headers: { Authorization: `Bearer ${token}` },
				}),
				fetch("/api/sync/tv-progress?since=0", {
					headers: { Authorization: `Bearer ${token}` },
				}),
				fetch("/api/sync/trakt-progress", {
					headers: { Authorization: `Bearer ${token}` },
				}),
			]);

			const diaryCount = diaryRes.ok ? ((await diaryRes.json()) as { count: number }).count : 0;
			const tvCount = tvRes.ok ? ((await tvRes.json()) as { items: unknown[] }).items.length : null;
			const traktCount = traktRes.ok
				? ((await traktRes.json()) as { items: unknown[] }).items.length
				: null;

			setCounts({ diary: diaryCount, tvProgress: tvCount, traktProgress: traktCount });
		} catch {
			// Silent fail
		} finally {
			setChecking(false);
		}
	}, [token]);

	useEffect(() => {
		if (isAuthenticated) fetchCounts();
	}, [isAuthenticated, fetchCounts]);

	async function clearDefaultRatings() {
		setClearingRatings(true);
		try {
			// Clear in localStorage
			let localCleared = 0;
			for (const entry of entries) {
				if (entry.source === "trakt" && entry.rating === DEFAULT_IMPORT_RATING) {
					updateEntry(entry.id, { rating: "" });
					localCleared++;
				}
			}

			// Clear in Turso
			if (token) {
				await fetch("/api/sync/clear-default-ratings", {
					method: "POST",
					headers: { Authorization: `Bearer ${token}` },
				});
			}

			console.log(`[ClearDefaultRatings] Cleared ${localCleared} local entries`);
			setRatingsCleared(true);
		} catch (err) {
			console.error("[ClearDefaultRatings] error:", err);
		} finally {
			setClearingRatings(false);
		}
	}

	if (!isAuthenticated) return null;

	return (
		<section className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-5 md:p-6">
			<h2 className="mb-4 flex items-center gap-2 font-heading text-lg font-semibold text-text-primary">
				<Cloud className="h-5 w-5 text-accent-teal" />
				Cross-Device Sync
			</h2>
			<div className="space-y-3">
				<div className="flex items-center gap-2 text-sm text-text-secondary">
					<User className="h-4 w-4" />
					<span>
						Connected as <strong className="text-text-primary">{username}</strong>
					</span>
				</div>

				{/* Turso data summary */}
				<div className="space-y-1.5 rounded-xl border border-white/[0.04] bg-white/[0.02] px-4 py-3 text-xs">
					<div className="flex items-center gap-2 pb-1 text-text-muted">
						<Database className="h-3 w-3" />
						Turso (source of truth)
					</div>
					<div className="flex justify-between text-text-secondary">
						<span>Diary entries</span>
						<span className="font-heading font-bold text-text-primary">
							{counts ? counts.diary.toLocaleString() : "—"}
						</span>
					</div>
					<div className="flex justify-between text-text-secondary">
						<span>TV episode records</span>
						<span className="font-heading font-bold text-text-primary">
							{counts?.tvProgress !== null && counts?.tvProgress !== undefined
								? counts.tvProgress.toLocaleString()
								: "—"}
						</span>
					</div>
					<div className="flex justify-between text-text-secondary">
						<span>Trakt show progress</span>
						<span className="font-heading font-bold text-text-primary">
							{counts?.traktProgress !== null && counts?.traktProgress !== undefined
								? counts.traktProgress.toLocaleString()
								: "—"}
						</span>
					</div>
				</div>

				{/* Fix default ratings */}
				{!ratingsCleared && (
					<div className="rounded-xl border border-accent-purple/20 bg-accent-purple/5 px-4 py-3">
						<p className="text-xs text-text-secondary">
							Trakt imports were given a default &quot;😊 Enjoyed it&quot; rating. Clear these so your
							actual Trakt ratings can sync.
						</p>
						<Button
							variant="outline"
							size="sm"
							className="mt-2"
							onClick={clearDefaultRatings}
							disabled={clearingRatings}
						>
							<Sparkles className={`h-3.5 w-3.5 ${clearingRatings ? "animate-spin" : ""}`} />
							{clearingRatings ? "Clearing..." : "Fix Trakt Ratings"}
						</Button>
					</div>
				)}
				{ratingsCleared && (
					<div className="flex items-center gap-2 rounded-xl border border-accent-teal/20 bg-accent-teal/5 px-4 py-3 text-xs text-accent-teal">
						<Check className="h-3.5 w-3.5" />
						Default ratings cleared. Trakt ratings will sync on next app load.
					</div>
				)}

				{/* Action buttons */}
				<div className="flex flex-wrap gap-2">
					<Button variant="teal" size="sm" onClick={fetchCounts} disabled={checking}>
						<RefreshCw className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`} />
						{checking ? "Checking..." : "Refresh Counts"}
					</Button>
					<Button variant="ghost-danger" size="sm" onClick={logout}>
						Disconnect
					</Button>
				</div>
			</div>
		</section>
	);
}
