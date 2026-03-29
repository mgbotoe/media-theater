"use client";

import { RotateCcw, Tv } from "lucide-react";
import { useDismissedShows } from "@/lib/hooks/use-dismissed-shows";

export function DismissedShows() {
	const { dismissedList, restore, loaded } = useDismissedShows();

	if (!loaded || dismissedList.length === 0) return null;

	return (
		<section className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-5 md:p-6">
			<h2 className="mb-4 font-heading text-lg font-semibold text-text-primary">
				Dismissed Shows
			</h2>
			<p className="mb-4 text-sm text-text-muted">
				Shows hidden from Continue Watching and Pick Back Up. Restore them to make them visible
				again.
			</p>
			<div className="space-y-2">
				{dismissedList.map((item) => (
					<div
						key={item.tmdbId}
						className="flex items-center justify-between rounded-lg bg-surface-raised px-4 py-3"
					>
						<div className="flex items-center gap-3">
							<Tv className="h-4 w-4 text-text-muted" />
							<span className="text-sm text-text-primary">
								Show #{item.tmdbId}
							</span>
							<span className="text-xs text-text-muted">
								Dismissed {new Date(item.dismissedAt).toLocaleDateString()}
							</span>
						</div>
						<button
							type="button"
							onClick={() => restore(item.tmdbId)}
							className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-accent-teal transition-colors hover:bg-accent-teal/10"
						>
							<RotateCcw className="h-3 w-3" />
							Restore
						</button>
					</div>
				))}
			</div>
		</section>
	);
}
