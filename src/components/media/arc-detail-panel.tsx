"use client";

import { cn } from "@/lib/utils";

interface Arc {
	id: string;
	name: string;
	startEpisode: number;
	endEpisode: number;
	description: string;
	isFiller: number;
	sortOrder: number;
	source: string;
}

interface ArcDetailPanelProps {
	arc: Arc;
	watchedCount: number;
	onEditRequest?: () => void;
	isAuthenticated: boolean;
}

/**
 * Expanded panel showing details for a selected story arc.
 * Displays episode range, progress, description, and filler badge.
 */
export function ArcDetailPanel({
	arc,
	watchedCount,
	onEditRequest,
	isAuthenticated,
}: ArcDetailPanelProps) {
	const total = arc.endEpisode - arc.startEpisode + 1;
	const percentage = total > 0 ? Math.round((watchedCount / total) * 100) : 0;
	const isFiller = arc.isFiller === 1;

	return (
		<div className="mt-3 border border-rule bg-panel p-4">
			<div className="mb-3 flex items-start justify-between gap-3">
				<div className="flex items-center gap-2">
					<h3 className="font-serif text-base font-medium text-ink">{arc.name}</h3>
					{isFiller && (
						<span className="rounded-[2px] bg-panel-2 px-2 py-0.5 text-xs font-medium text-ink-dim">
							Filler
						</span>
					)}
				</div>

				{isAuthenticated && onEditRequest && (
					<button
						type="button"
						onClick={onEditRequest}
						className="shrink-0 rounded-[2px] px-2 py-1 text-xs text-ink-dim transition-colors hover:bg-panel-2 hover:text-ink"
					>
						Edit
					</button>
				)}
			</div>

			<p className="mb-4 text-sm text-ink-dim">{arc.description}</p>

			<div className="mb-3 flex items-center justify-between text-xs text-ink-dim">
				<span>
					Ep {arc.startEpisode}–{arc.endEpisode} ({total} episodes)
				</span>
				<span>
					{watchedCount}/{total} watched
				</span>
			</div>

			<div className="h-1.5 w-full overflow-hidden rounded-full bg-panel-2">
				<div
					className={cn(
						"h-full rounded-full transition-all duration-500",
						isFiller ? "bg-ink-dim/60" : "bg-brand",
					)}
					style={{ width: `${percentage}%` }}
				/>
			</div>

			<div className="mt-1.5 text-right text-xs text-ink-dim">{percentage}%</div>
		</div>
	);
}
