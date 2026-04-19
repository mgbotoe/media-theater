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
			className={`group flex items-center gap-4 border-l-2 bg-panel p-3 transition-all duration-200 hover:bg-panel-2 hover:pl-[calc(0.75rem+8px)] md:p-4 md:hover:pl-[calc(1rem+8px)] ${
				isWatched
					? "border-brand/30 opacity-60"
					: isToday
						? "border-brand hover:border-brand"
						: isPast
							? "border-rule/50 opacity-60"
							: "border-rule hover:border-brand"
			}`}
		>
			{/* Poster — canonical sharp corners + rule border */}
			<div className="relative h-16 w-11 flex-shrink-0 overflow-hidden border border-rule bg-panel-2 md:h-20 md:w-14">
				{poster ? (
					<Image src={poster} alt={episode.showTitle} fill sizes="56px" className="object-cover" />
				) : (
					<div className="flex h-full w-full items-center justify-center">
						<Tv className="h-4 w-4 text-ink-faint" />
					</div>
				)}
			</div>

			{/* Info */}
			<div className="min-w-0 flex-1">
				<h3 className="truncate font-serif text-base font-medium leading-tight text-ink transition-colors group-hover:text-brand-ink">
					{episode.showTitle}
				</h3>
				<p className="mt-1 truncate font-mono text-[10px] tracking-[0.15em] text-ink-faint uppercase">
					S{String(episode.seasonNumber).padStart(2, "0")}E
					{String(episode.episodeNumber).padStart(2, "0")}
					{episode.episodeTitle && ` · ${episode.episodeTitle}`}
				</p>
				{episode.runtime && (
					<p className="mt-0.5 font-mono text-[9px] tracking-[0.16em] text-ink-faint uppercase">
						{episode.runtime}m
					</p>
				)}
			</div>

			{/* Countdown chip */}
			<div className="flex flex-shrink-0 flex-col items-end gap-2">
				<span
					className={`inline-flex items-center border px-2.5 py-1 font-mono text-[10px] tracking-[0.16em] uppercase ${
						isAiringNow
							? "animate-pulse border-brand text-brand"
							: isPast
								? "border-rule/50 text-ink-faint"
								: "border-rule text-ink-dim"
					}`}
				>
					{isAiringNow && <Clock className="mr-1 inline h-2.5 w-2.5" />}
					{countdown}
				</span>

				{/* Mark as watched — canonical sharp button */}
				<button
					type="button"
					onClick={toggleWatched}
					className={`flex h-7 w-7 items-center justify-center border transition-all duration-200 ${
						isWatched
							? "border-brand bg-brand text-background"
							: "border-rule bg-transparent text-ink-faint opacity-0 group-hover:opacity-100 hover:border-brand hover:text-brand-ink"
					}`}
					aria-label={isWatched ? "Mark as unwatched" : "Mark as watched"}
				>
					<Check className="h-3.5 w-3.5" />
				</button>
			</div>
		</Link>
	);
}
