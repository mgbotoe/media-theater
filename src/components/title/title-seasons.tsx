"use client";

import Image from "next/image";
import { tmdbPosterUrl } from "@/lib/constants";
import { useTvProgress } from "@/lib/hooks/use-tv-progress";

interface Season {
	seasonNumber: number;
	name: string;
	posterPath: string | null;
	airYear: string | null;
	episodeCount: number;
}

interface TitleSeasonsProps {
	showId: string;
	seasons: Season[];
}

/**
 * Editorial seasons grid — poster per season, watched progress bar underneath,
 * episode count + air year as mono meta. Visual counterpart to the detailed
 * TvProgressTracker below. Pulls watched state from useTvProgress.
 */
export function TitleSeasons({ showId, seasons }: TitleSeasonsProps) {
	const { getSeasonProgress } = useTvProgress(showId);

	if (seasons.length === 0) return null;

	return (
		<section className="mx-auto mt-14 max-w-[1400px] px-4 md:px-12">
			<div className="mb-6 grid grid-cols-[auto_1fr_auto] items-baseline gap-6 border-b border-rule pb-5">
				<span className="font-serif text-5xl font-medium text-ink-faint tabular-nums md:text-6xl">
					01
				</span>
				<div>
					<div className="mb-2 flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
						<span className="text-brand-ink">/01/</span>
						<span>The Seasons</span>
					</div>
					<h2
						className="font-serif text-3xl font-medium text-ink md:text-4xl"
						style={{ letterSpacing: "-0.01em" }}
					>
						{seasons.length === 1 ? "One season" : `${seasons.length} seasons`}{" "}
						<em className="text-brand-ink" style={{ fontStyle: "italic" }}>
							on the shelf.
						</em>
					</h2>
				</div>
				<span className="font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
					{seasons.reduce((acc, s) => acc + s.episodeCount, 0)} episodes
				</span>
			</div>

			<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5 md:gap-5">
				{seasons.map((s, i) => {
					const progress = getSeasonProgress(s.seasonNumber, s.episodeCount);
					const posterSrc = tmdbPosterUrl(s.posterPath, "md");
					const isComplete = progress.percent >= 100 && s.episodeCount > 0;
					const isStarted = progress.watched > 0;

					return (
						<div
							key={s.seasonNumber}
							className="group"
							style={{ animation: `fadeUp 0.4s ease-out ${i * 0.05}s backwards` }}
						>
							<div
								className={`relative aspect-[2/3] overflow-hidden border bg-panel transition-all group-hover:-translate-y-1 ${
									isComplete || isStarted
										? "border-brand/50 group-hover:border-brand"
										: "border-rule group-hover:border-brand"
								}`}
							>
								{posterSrc ? (
									<Image
										src={posterSrc}
										alt={s.name}
										fill
										sizes="(min-width: 768px) 220px, 50vw"
										className={`object-cover transition-all duration-500 group-hover:scale-[1.03] ${
											isStarted ? "" : "grayscale-[0.35]"
										}`}
									/>
								) : (
									<div className="flex h-full w-full items-center justify-center font-serif text-3xl text-ink-faint">
										S{s.seasonNumber}
									</div>
								)}

								{/* Season number badge */}
								<div className="absolute top-2 left-2 border border-rule bg-[rgba(11,11,13,0.85)] px-2 py-0.5 font-mono text-[10px] tracking-[0.15em] text-ink uppercase backdrop-blur-sm">
									S{String(s.seasonNumber).padStart(2, "0")}
								</div>

								{/* Watched ribbon */}
								{isComplete && (
									<div className="absolute top-2 right-2 border border-brand/50 bg-[rgba(11,11,13,0.85)] px-2 py-0.5 font-mono text-[10px] tracking-[0.15em] text-brand uppercase backdrop-blur-sm">
										★ Seen
									</div>
								)}

								{/* Progress strip at bottom */}
								{s.episodeCount > 0 && (
									<div className="absolute inset-x-0 bottom-0 h-1 bg-panel-2">
										<div
											className={`h-full transition-all duration-500 ${
												isComplete ? "bg-brand" : isStarted ? "bg-brand/60" : "bg-rule"
											}`}
											style={{ width: `${progress.percent}%` }}
										/>
									</div>
								)}
							</div>

							<div className="mt-3">
								<div className="font-serif text-base font-medium leading-tight text-ink group-hover:text-brand-ink">
									{s.name}
								</div>
								<div className="mt-1 font-mono text-[9px] tracking-[0.18em] text-ink-faint uppercase">
									{s.episodeCount} {s.episodeCount === 1 ? "ep" : "eps"}
									{s.airYear && <span className="text-ink-whisper"> · </span>}
									{s.airYear}
								</div>
								{s.episodeCount > 0 && isStarted && (
									<div className="mt-0.5 font-mono text-[9px] tracking-[0.18em] text-brand-ink tabular-nums uppercase">
										{progress.watched}/{s.episodeCount} watched
									</div>
								)}
							</div>
						</div>
					);
				})}
			</div>
		</section>
	);
}
