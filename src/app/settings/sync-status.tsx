"use client";

import { Cloud, Database, RefreshCw, User } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/hooks/use-auth";

interface TursoCounts {
	diary: number;
	tvProgress: number | null;
	traktProgress: number | null;
}

export function SyncStatus() {
	const { isAuthenticated, username, token, logout } = useAuth();
	const [counts, setCounts] = useState<TursoCounts | null>(null);
	const [checking, setChecking] = useState(false);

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

				{/* Action buttons */}
				<div className="flex flex-wrap gap-2">
					<button
						type="button"
						onClick={fetchCounts}
						disabled={checking}
						className="inline-flex items-center gap-2 rounded-[10px] bg-accent-teal/10 px-4 py-2 text-[13px] font-semibold text-accent-teal transition-all duration-200 hover:bg-accent-teal/20 disabled:opacity-50"
					>
						<RefreshCw className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`} />
						{checking ? "Checking..." : "Refresh Counts"}
					</button>
					<button
						type="button"
						onClick={logout}
						className="rounded-[10px] border border-white/[0.08] bg-white/[0.06] px-4 py-2 text-[13px] font-semibold text-text-secondary transition-all duration-200 hover:text-accent-red"
					>
						Disconnect
					</button>
				</div>
			</div>
		</section>
	);
}
