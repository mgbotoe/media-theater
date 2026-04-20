"use client";

import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { useTvProgress } from "@/lib/hooks/use-tv-progress";
import { cn } from "@/lib/utils";
import type { TmdbEpisode } from "@/types/tmdb";

interface TvProgressProps {
	showId: string;
	seasons: {
		seasonNumber: number;
		name: string;
		episodes: TmdbEpisode[];
	}[];
}

export function TvProgressTracker({ showId, seasons }: TvProgressProps) {
	const { loaded, isEpisodeWatched, toggleEpisode, getSeasonProgress } = useTvProgress(showId);
	const [expandedSeason, setExpandedSeason] = useState<number | null>(null);

	if (!loaded || seasons.length === 0) return null;

	return (
		<section>
			<h2 className="mb-3 font-serif text-xl font-medium text-ink">Episode Tracker</h2>

			<div className="space-y-2">
				{seasons.map((season) => {
					const progress = getSeasonProgress(season.seasonNumber, season.episodes.length);
					const isExpanded = expandedSeason === season.seasonNumber;

					return (
						<div key={season.seasonNumber} className="overflow-hidden border border-rule bg-panel">
							<button
								type="button"
								onClick={() => setExpandedSeason(isExpanded ? null : season.seasonNumber)}
								className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-panel-2"
							>
								<span className="font-serif text-sm font-medium text-ink">{season.name}</span>
								<div className="flex-1">
									<div className="h-2 overflow-hidden rounded-full bg-panel-2">
										<div
											className={cn(
												"h-full rounded-full transition-all",
												progress.percent === 100 ? "bg-brand" : "bg-brand/60",
											)}
											style={{ width: `${progress.percent}%` }}
										/>
									</div>
								</div>
								<span className="text-xs text-ink-faint">
									{progress.watched}/{progress.total}
								</span>
								{isExpanded ? (
									<ChevronUp className="h-4 w-4 text-ink-faint" />
								) : (
									<ChevronDown className="h-4 w-4 text-ink-faint" />
								)}
							</button>

							{isExpanded && (
								<div className="border-t border-rule px-4 py-2">
									<div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
										{season.episodes.map((ep) => {
											const watched = isEpisodeWatched(season.seasonNumber, ep.episode_number);
											return (
												<button
													type="button"
													key={ep.id}
													onClick={() => toggleEpisode(season.seasonNumber, ep.episode_number)}
													className={cn(
														"flex items-center gap-2 rounded-[2px] px-3 py-2 text-left text-xs transition-colors",
														watched ? "bg-brand/10 text-brand" : "text-ink-dim hover:bg-panel-2",
													)}
												>
													<div
														className={cn(
															"flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-[2px] border",
															watched ? "border-brand bg-brand" : "border-rule",
														)}
													>
														{watched && <Check className="h-3 w-3 text-white" />}
													</div>
													<span className="font-medium">E{ep.episode_number}</span>
													{ep.name && <span className="truncate text-ink-faint">{ep.name}</span>}
												</button>
											);
										})}
									</div>
								</div>
							)}
						</div>
					);
				})}
			</div>
		</section>
	);
}
