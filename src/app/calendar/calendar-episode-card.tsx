"use client";

import { Check, Clock, Tv } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useMemo } from "react";
import type { CalendarEpisode } from "@/app/api/trakt/calendar/route";
import { tmdbPosterUrl } from "@/lib/constants";
import { useTvProgressContext } from "@/lib/hooks/tv-progress-context";
import { slugify } from "@/lib/utils";

interface CalendarEpisodeCardProps {
	episode: CalendarEpisode;
	isToday: boolean;
	isPast: boolean;
}

function getCountdown(airsAt: string): string {
	const now = Date.now();
	const airTime = new Date(airsAt).getTime();
	const diff = airTime - now;

	if (diff < 0 && diff > -3 * 60 * 60 * 1000) return "Airing now";
	if (diff < 0) return "Aired";
	if (diff < 60 * 60 * 1000) return `in ${Math.ceil(diff / 60000)}m`;
	if (diff < 24 * 60 * 60 * 1000) return `in ${Math.round(diff / 3600000)}h`;
	const days = Math.ceil(diff / 86400000);
	return `in ${days}d`;
}

export function CalendarEpisodeCard({ episode, isToday, isPast }: CalendarEpisodeCardProps) {
	const poster = tmdbPosterUrl(episode.posterPath, "sm");
	const showSlug = slugify("tv", episode.showTmdbId);
	const countdown = useMemo(() => getCountdown(episode.airsAt), [episode.airsAt]);
	const isAiringNow = countdown === "Airing now";

	const tvCtx = useTvProgressContext();
	const isWatched = tvCtx.isEpisodeWatched(showSlug, episode.seasonNumber, episode.episodeNumber);

	const toggleWatched = useCallback(
		(e: React.MouseEvent) => {
			e.preventDefault();
			e.stopPropagation();
			tvCtx.toggleEpisode(showSlug, episode.seasonNumber, episode.episodeNumber);
		},
		[tvCtx, showSlug, episode.seasonNumber, episode.episodeNumber],
	);

	return (
		<Link
			href={`/title/${showSlug}`}
			className={`group flex items-center gap-4 rounded-xl border p-3 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg md:p-4 ${
				isWatched
					? "border-accent-teal/20 bg-accent-teal/5 opacity-60"
					: isToday
						? "border-accent-teal/15 bg-accent-teal/[0.03] hover:border-accent-teal/30"
						: isPast
							? "border-border/50 bg-black/[0.02] opacity-60"
							: "border-border bg-black/[0.03] hover:border-accent-purple/20"
			}`}
		>
			{/* Poster */}
			<div className="relative h-16 w-11 flex-shrink-0 overflow-hidden rounded-lg md:h-20 md:w-14">
				{poster ? (
					<Image src={poster} alt={episode.showTitle} fill sizes="56px" className="object-cover" />
				) : (
					<div className="flex h-full w-full items-center justify-center bg-surface-raised">
						<Tv className="h-4 w-4 text-text-muted" />
					</div>
				)}
			</div>

			{/* Info */}
			<div className="min-w-0 flex-1">
				<h3 className="truncate text-sm font-semibold text-text-primary transition-colors group-hover:text-accent-teal">
					{episode.showTitle}
				</h3>
				<p className="mt-0.5 truncate text-xs text-text-muted">
					S{String(episode.seasonNumber).padStart(2, "0")}E
					{String(episode.episodeNumber).padStart(2, "0")}
					{episode.episodeTitle && ` · ${episode.episodeTitle}`}
				</p>
				{episode.runtime && (
					<p className="mt-0.5 text-[10px] text-text-muted">{episode.runtime}m</p>
				)}
			</div>

			{/* Countdown chip */}
			<div className="flex flex-shrink-0 flex-col items-end gap-2">
				<span
					className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
						isAiringNow
							? "animate-pulse bg-accent-teal/20 text-accent-teal"
							: isPast
								? "bg-black/[0.04] text-text-muted"
								: "bg-black/[0.06] text-text-secondary"
					}`}
				>
					{isAiringNow && <Clock className="mr-1 inline h-2.5 w-2.5" />}
					{countdown}
				</span>

				{/* Mark as watched button */}
				<button
					type="button"
					onClick={toggleWatched}
					className={`flex h-7 w-7 items-center justify-center rounded-lg border transition-all duration-200 ${
						isWatched
							? "border-accent-teal/30 bg-accent-teal/20 text-accent-teal"
							: "border-border bg-transparent text-text-muted opacity-0 group-hover:opacity-100 hover:border-accent-teal/30 hover:text-accent-teal"
					}`}
					aria-label={isWatched ? "Mark as unwatched" : "Mark as watched"}
				>
					<Check className="h-3.5 w-3.5" />
				</button>
			</div>
		</Link>
	);
}
