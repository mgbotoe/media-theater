import { Film, Tv } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { tmdbPosterUrl } from "@/lib/constants";
import type { MediaCard } from "@/types/media";
import { AnimeBadge } from "./anime-badge";
import { CardActionsOverlay } from "./card-actions-overlay";
import { PosterFallback } from "./poster-fallback";
import { RatingPills } from "./rating-badge";
import { RdBadge } from "./rd-badge";
import { ScrollRow } from "./scroll-row";
import { SectionHeader } from "./section-header";
import { WatchedBadge } from "./watched-badge";

interface HomeCardRowProps {
	title: string;
	items: MediaCard[];
	icon?: string;
	iconColor?: "red" | "teal" | "gold" | "purple";
	seeAllHref?: string;
	/** Per-card dismiss callback (used by BYW rows) */
	onDismiss?: (titleId: string) => void;
}

/**
 * Standard homepage card row — horizontal scroll with lift + shadow + purple glow.
 * Matches prototype's `.card` / `.card-scroll` sections.
 */
export function HomeCardRow({
	title,
	items,
	icon,
	iconColor,
	seeAllHref,
	onDismiss,
}: HomeCardRowProps) {
	if (items.length === 0) return null;

	return (
		<section>
			<SectionHeader title={title} icon={icon} iconColor={iconColor} seeAllHref={seeAllHref} />
			<ScrollRow className="gap-3.5 py-1 pb-4">
				{items.map((item, i) => (
					<HomeCard
						key={item.id || `card-${i}`}
						media={item}
						onDismiss={onDismiss ? () => onDismiss(item.id) : undefined}
					/>
				))}
			</ScrollRow>
		</section>
	);
}

function HomeCard({ media, onDismiss }: { media: MediaCard; onDismiss?: () => void }) {
	const posterUrl = tmdbPosterUrl(media.posterPath, "sm");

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
					onDismiss={onDismiss}
				/>

				{/* Media type indicator */}
				<div className="absolute top-2 right-2 z-20 flex items-center gap-1">
					{media.isAnime && <AnimeBadge />}
					<div className="flex h-5 w-5 items-center justify-center rounded-full bg-black/50 backdrop-blur-sm">
						{media.mediaType === "tv" ? (
							<Tv className="h-2.5 w-2.5 text-accent-teal" />
						) : (
							<Film className="h-2.5 w-2.5 text-accent-gold" />
						)}
					</div>
				</div>

				{/* Score badge */}
				{media.score !== null && media.score > 0 && (
					<div className="absolute bottom-2 left-2 z-20 rounded-md border border-[rgba(52,209,191,0.2)] bg-black/50 px-2 py-0.5 font-heading text-xs font-bold text-accent-teal backdrop-blur-lg">
						{media.score}
					</div>
				)}

				{/* RD streamable indicator */}
				<RdBadge titleId={media.id} />

				{/* Watched / TV progress indicator */}
				<WatchedBadge titleId={media.id} mediaType={media.mediaType} />
			</div>

			<h4 className="mt-2.5 line-clamp-2 text-[13px] font-medium leading-[1.3] text-text-primary transition-colors duration-200 group-hover:text-accent-red">
				{media.title}
			</h4>
			{(media.year || media.certification) && (
				<span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-text-muted">
					{media.year}
					{media.certification && (
						<span className="rounded border border-black/[0.12] px-1 py-px text-[9px] font-bold leading-none">
							{media.certification}
						</span>
					)}
				</span>
			)}
			{media.ratings && media.ratings.length > 0 && (
				<RatingPills ratings={media.ratings} className="mt-1.5" />
			)}
		</Link>
	);
}
