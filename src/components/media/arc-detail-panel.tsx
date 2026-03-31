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
		<div className="mt-3 rounded-xl border border-border bg-surface p-4">
			<div className="mb-3 flex items-start justify-between gap-3">
				<div className="flex items-center gap-2">
					<h3 className="font-heading text-base font-semibold text-text-primary">{arc.name}</h3>
					{isFiller && (
						<span className="rounded-full bg-surface-raised px-2 py-0.5 text-xs font-medium text-text-secondary">
							Filler
						</span>
					)}
				</div>

				{isAuthenticated && onEditRequest && (
					<button
						type="button"
						onClick={onEditRequest}
						className="shrink-0 rounded-lg px-2 py-1 text-xs text-text-secondary transition-colors hover:bg-surface-raised hover:text-text-primary"
					>
						Edit
					</button>
				)}
			</div>

			<p className="mb-4 text-sm text-text-secondary">{arc.description}</p>

			<div className="mb-3 flex items-center justify-between text-xs text-text-secondary">
				<span>
					Ep {arc.startEpisode}–{arc.endEpisode} ({total} episodes)
				</span>
				<span>
					{watchedCount}/{total} watched
				</span>
			</div>

			<div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-raised">
				<div
					className={cn(
						"h-full rounded-full transition-all duration-500",
						isFiller
							? "bg-text-secondary/40"
							: percentage === 100
								? "bg-teal-500"
								: "bg-purple-500",
					)}
					style={{ width: `${percentage}%` }}
				/>
			</div>

			<div className="mt-1.5 text-right text-xs text-text-secondary">{percentage}%</div>
		</div>
	);
}
