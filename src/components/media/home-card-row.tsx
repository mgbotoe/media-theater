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
	/** Optional mono eyebrow label shown above the title (e.g. 'BECAUSE YOU WATCHED') */
	eyebrow?: string;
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
	eyebrow,
	onDismiss,
}: HomeCardRowProps) {
	if (items.length === 0) return null;

	return (
		<section>
			<SectionHeader title={title} icon={icon} seeAllHref={seeAllHref} eyebrow={eyebrow} />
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
			<div className="relative overflow-hidden transition-all duration-[350ms] ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.03]">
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
							<Tv className="h-2.5 w-2.5 text-brand" />
						) : (
							<Film className="h-2.5 w-2.5 text-ink-dim" />
						)}
					</div>
				</div>

				{/* Score badge */}
				{media.score !== null && media.score > 0 && (
					<div className="absolute bottom-2 left-2 z-20 rounded-[2px] border border-rule bg-black/50 px-2 py-0.5 font-mono text-xs font-medium text-brand-ink backdrop-blur-lg">
						{media.score}
					</div>
				)}

				{/* RD streamable indicator */}
				<RdBadge titleId={media.id} />

				{/* Watched / TV progress indicator */}
				<WatchedBadge titleId={media.id} mediaType={media.mediaType} />
			</div>

			<h4 className="mt-2.5 line-clamp-2 text-[13px] font-medium leading-[1.3] text-ink transition-colors duration-200 group-hover:text-brand">
				{media.title}
			</h4>
			{(media.year || media.certification) && (
				<span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-faint">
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
