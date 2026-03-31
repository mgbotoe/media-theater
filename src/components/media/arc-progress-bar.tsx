"use client";

import { useState } from "react";
import { getArcProgress } from "@/lib/arc-utils";
import { cn } from "@/lib/utils";

interface Arc {
	id: string;
	name: string;
	startEpisode: number;
	endEpisode: number;
	isFiller: number;
}

interface ArcProgressBarProps {
	arcs: Arc[];
	totalEpisodes: number;
	watchedAbsolute: Set<number>;
	selectedArcId: string | null;
	onSelectArc: (arcId: string) => void;
}

/**
 * Segmented horizontal progress bar (subway-map style).
 * Each arc is a proportional segment. Canon arcs are solid,
 * filler arcs use a dimmer stripe. Click to select an arc.
 */
export function ArcProgressBar({
	arcs,
	totalEpisodes,
	watchedAbsolute,
	selectedArcId,
	onSelectArc,
}: ArcProgressBarProps) {
	const [hoveredArcId, setHoveredArcId] = useState<string | null>(null);

	// Find current episode position (highest watched + 1)
	const maxWatched = watchedAbsolute.size > 0 ? Math.max(...watchedAbsolute) : 0;
	const currentEp = maxWatched > 0 ? maxWatched + 1 : null;

	if (totalEpisodes === 0) return null;

	const tooltipArc = hoveredArcId ? arcs.find((a) => a.id === hoveredArcId) : null;
	const tooltipProgress = tooltipArc
		? getArcProgress(tooltipArc.startEpisode, tooltipArc.endEpisode, watchedAbsolute)
		: null;

	return (
		<div className="relative">
			{/* Tooltip */}
			{tooltipArc && tooltipProgress && (
				<div className="pointer-events-none absolute -top-10 left-1/2 z-10 -translate-x-1/2 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-text-primary shadow-lg whitespace-nowrap">
					<span className="font-medium">{tooltipArc.name}</span>
					<span className="ml-2 text-text-secondary">
						Ep {tooltipArc.startEpisode}–{tooltipArc.endEpisode} · {tooltipProgress.percentage}%
					</span>
				</div>
			)}

			{/* Bar */}
			<div className="relative flex h-3 w-full gap-px overflow-hidden rounded-full">
				{arcs.map((arc) => {
					const arcTotal = arc.endEpisode - arc.startEpisode + 1;
					const widthPct = (arcTotal / totalEpisodes) * 100;
					const progress = getArcProgress(arc.startEpisode, arc.endEpisode, watchedAbsolute);
					const isFiller = arc.isFiller === 1;
					const isSelected = selectedArcId === arc.id;
					const isCompleted = progress.percentage === 100;

					return (
						<button
							key={arc.id}
							type="button"
							onClick={() => onSelectArc(arc.id)}
							onMouseEnter={() => setHoveredArcId(arc.id)}
							onMouseLeave={() => setHoveredArcId(null)}
							className={cn(
								"relative h-full cursor-pointer transition-all duration-150",
								isSelected && "ring-2 ring-white/40 ring-inset",
							)}
							style={{ width: `${widthPct}%` }}
							aria-label={`${arc.name}: episodes ${arc.startEpisode}–${arc.endEpisode}`}
						>
							{/* Background track */}
							<div
								className={cn(
									"absolute inset-0",
									isFiller ? "bg-surface-raised/60" : "bg-surface-raised",
								)}
							/>

							{/* Watched fill */}
							{progress.watched > 0 && (
								<div
									className={cn(
										"absolute inset-y-0 left-0 transition-all duration-500",
										isFiller
											? "bg-text-secondary/30"
											: isCompleted
												? "bg-teal-500"
												: "bg-purple-500",
									)}
									style={{ width: `${progress.percentage}%` }}
								/>
							)}

							{/* Filler diagonal stripe overlay */}
							{isFiller && (
								<div
									className="absolute inset-0 opacity-20"
									style={{
										backgroundImage:
											"repeating-linear-gradient(45deg, transparent, transparent 3px, rgba(255,255,255,0.3) 3px, rgba(255,255,255,0.3) 4px)",
									}}
								/>
							)}
						</button>
					);
				})}
			</div>

			{/* Current position pulse */}
			{currentEp !== null && currentEp <= totalEpisodes && (
				<div
					className="pointer-events-none absolute top-1/2 -translate-y-1/2"
					style={{ left: `${((currentEp - 1) / totalEpisodes) * 100}%` }}
				>
					<span className="relative flex h-3 w-3">
						<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-purple-400 opacity-75" />
						<span className="relative inline-flex h-3 w-3 rounded-full bg-purple-500" />
					</span>
				</div>
			)}
		</div>
	);
}
