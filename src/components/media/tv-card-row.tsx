"use client";

import { Film, Tv } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { tmdbPosterUrl } from "@/lib/constants";
import { useTraktProgressContext } from "@/lib/hooks/trakt-progress-context";
import type { MediaCard } from "@/types/media";
import { CardActionsOverlay } from "./card-actions-overlay";
import { PosterFallback } from "./poster-fallback";
import { RdBadge } from "./rd-badge";
import { ScrollRow } from "./scroll-row";
import { SectionHeader } from "./section-header";
import { WatchedBadge } from "./watched-badge";

interface TvCardRowProps {
	title: string;
	items: MediaCard[];
	icon?: string;
	iconColor?: "red" | "teal" | "gold" | "purple";
	seeAllHref?: string;
}

/**
 * TV-aware card row — shows episode progress bars and next episode info
 * when Trakt progress is available for a show.
 */
export function TvCardRow({ title, items, icon, iconColor, seeAllHref }: TvCardRowProps) {
	if (items.length === 0) return null;

	return (
		<section>
			<SectionHeader title={title} icon={icon} iconColor={iconColor} seeAllHref={seeAllHref} />
			<ScrollRow className="gap-3.5 py-1 pb-4">
				{items.map((item, i) => (
					<TvCard key={item.id || `tv-${i}`} media={item} />
				))}
			</ScrollRow>
		</section>
	);
}

function TvCard({ media }: { media: MediaCard }) {
	const posterUrl = tmdbPosterUrl(media.posterPath, "sm");
	const { getProgress } = useTraktProgressContext();

	// Extract tmdbId from "tv-12345" format
	const tmdbId = media.id.replace("tv-", "");
	const cached = getProgress(tmdbId);

	const nextEp = cached?.progress?.next_episode;
	const remaining = cached?.remaining ?? null;
	const aired = cached?.progress?.aired ?? null;
	const completed = cached?.progress?.completed ?? null;
	const progressPct =
		aired && aired > 0 && completed !== null ? Math.round((completed / aired) * 100) : null;

	const episodeLabel = nextEp
		? `S${String(nextEp.season).padStart(2, "0")}E${String(nextEp.number).padStart(2, "0")}`
		: null;

	return (
		<Link href={`/title/${media.id}`} className="group w-[165px] flex-shrink-0 cursor-pointer">
			<div className="relative overflow-hidden rounded-[10px] transition-all duration-[350ms] ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.03] group-hover:shadow-[0_14px_36px_rgba(0,0,0,0.5),0_0_16px_var(--accent-purple-glow)]">
				{posterUrl ? (
					<div className="relative aspect-[2/3]">
						<div className="shimmer-skeleton absolute inset-0" />
						<Image
							src={posterUrl}
							alt={media.title}
							width={165}
							height={248}
							sizes="165px"
							className="relative aspect-[2/3] w-full object-cover"
						/>
					</div>
				) : (
					<div className="aspect-[2/3]">
						<PosterFallback title={media.title} />
					</div>
				)}

				{/* Quick-action overlay */}
				<CardActionsOverlay
					titleId={media.id}
					title={media.title}
					posterPath={media.posterPath}
					mediaType={media.mediaType}
					year={media.year}
				/>

				{/* Media type indicator */}
				<div className="absolute top-2 right-2 z-20 flex h-5 w-5 items-center justify-center rounded-full bg-black/50 backdrop-blur-sm">
					{media.mediaType === "tv" ? (
						<Tv className="h-2.5 w-2.5 text-accent-teal" />
					) : (
						<Film className="h-2.5 w-2.5 text-accent-gold" />
					)}
				</div>

				{/* Score badge */}
				{media.score !== null && media.score > 0 && (
					<div className="absolute bottom-2 left-2 z-20 rounded-md border border-[rgba(52,209,191,0.2)] bg-black/50 px-2 py-0.5 font-heading text-xs font-bold text-accent-teal backdrop-blur-lg">
						{media.score}
					</div>
				)}

				<RdBadge titleId={media.id} />
				<WatchedBadge titleId={media.id} mediaType={media.mediaType} />

				{/* Progress bar at bottom edge */}
				{progressPct !== null && progressPct > 0 && (
					<div className="absolute bottom-0 left-0 right-0 h-[3px] bg-black/40">
						<div
							className="h-full bg-accent-purple transition-all duration-300"
							style={{ width: `${Math.min(progressPct, 100)}%` }}
						/>
					</div>
				)}
			</div>

			<h4 className="mt-2.5 line-clamp-2 text-[13px] font-medium leading-[1.3] text-text-primary transition-colors duration-200 group-hover:text-accent-red">
				{media.title}
			</h4>

			{/* Episode progress info */}
			{episodeLabel && remaining !== null ? (
				<span className="mt-0.5 block text-[11px] text-accent-purple">
					{episodeLabel} · {remaining} left
				</span>
			) : (
				media.year && <span className="mt-0.5 block text-[11px] text-text-muted">{media.year}</span>
			)}
		</Link>
	);
}
