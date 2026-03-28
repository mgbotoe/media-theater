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
			<h2 className="mb-3 font-heading text-xl font-bold text-text-primary">Episode Tracker</h2>

			<div className="space-y-2">
				{seasons.map((season) => {
					const progress = getSeasonProgress(season.seasonNumber, season.episodes.length);
					const isExpanded = expandedSeason === season.seasonNumber;

					return (
						<div
							key={season.seasonNumber}
							className="overflow-hidden rounded-lg border border-border bg-surface"
						>
							<button
								type="button"
								onClick={() => setExpandedSeason(isExpanded ? null : season.seasonNumber)}
								className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-raised"
							>
								<span className="font-heading text-sm font-bold text-text-primary">
									{season.name}
								</span>
								<div className="flex-1">
									<div className="h-2 overflow-hidden rounded-full bg-surface-raised">
										<div
											className={cn(
												"h-full rounded-full transition-all",
												progress.percent === 100 ? "bg-accent-teal" : "bg-accent-purple/60",
											)}
											style={{ width: `${progress.percent}%` }}
										/>
									</div>
								</div>
								<span className="text-xs text-text-muted">
									{progress.watched}/{progress.total}
								</span>
								{isExpanded ? (
									<ChevronUp className="h-4 w-4 text-text-muted" />
								) : (
									<ChevronDown className="h-4 w-4 text-text-muted" />
								)}
							</button>

							{isExpanded && (
								<div className="border-t border-border px-4 py-2">
									<div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
										{season.episodes.map((ep) => {
											const watched = isEpisodeWatched(season.seasonNumber, ep.episode_number);
											return (
												<button
													type="button"
													key={ep.id}
													onClick={() => toggleEpisode(season.seasonNumber, ep.episode_number)}
													className={cn(
														"flex items-center gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors",
														watched
															? "bg-accent-teal/10 text-accent-teal"
															: "text-text-secondary hover:bg-surface-raised",
													)}
												>
													<div
														className={cn(
															"flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md border",
															watched ? "border-accent-teal bg-accent-teal" : "border-border",
														)}
													>
														{watched && <Check className="h-3 w-3 text-white" />}
													</div>
													<span className="font-medium">E{ep.episode_number}</span>
													{ep.name && <span className="truncate text-text-muted">{ep.name}</span>}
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
