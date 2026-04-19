import Image from "next/image";
import Link from "next/link";
import { tmdbPosterUrl } from "@/lib/constants";
import type { MediaCard } from "@/types/media";
import { PosterFallback } from "./poster-fallback";
import { RdBadge } from "./rd-badge";
import { WatchedBadge } from "./watched-badge";

interface SpotlightGridProps {
	items: MediaCard[];
}

/**
 * Compact horizontal poster rail — replaces the old 2-row big/small grid.
 * Cuts ~400px of vertical scroll on home. Canonical tokens: sharp corners,
 * border-rule → brand on hover, grayscale idle → full color, fade edges,
 * snap scroll. Matches Known For / Company Kept / Stats Year Rail pattern.
 */
export function SpotlightGrid({ items }: SpotlightGridProps) {
	if (items.length < 7) return null;

	return (
		<div className="relative">
			{/* Left + right fade gradients */}
			<div
				className="pointer-events-none absolute inset-y-0 left-0 z-[1] w-10 md:-left-12 md:w-16"
				style={{
					background: "linear-gradient(to right, var(--background) 0%, transparent 100%)",
				}}
			/>
			<div
				className="pointer-events-none absolute inset-y-0 right-0 z-[1] w-10 md:-right-12 md:w-16"
				style={{
					background: "linear-gradient(to left, var(--background) 0%, transparent 100%)",
				}}
			/>

			<div
				className="scrollbar-hide -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:-mx-12 md:gap-5 md:px-12"
				style={{ scrollPaddingLeft: "1rem" }}
			>
				{items.slice(0, 12).map((media, i) => (
					<SpotCard key={media.id || `spot-${i}`} media={media} index={i} />
				))}
			</div>
		</div>
	);
}

function SpotCard({ media, index }: { media: MediaCard; index: number }) {
	const posterUrl = tmdbPosterUrl(media.posterPath, "md");

	return (
		<Link
			href={`/title/${media.id}`}
			className="group w-[150px] flex-shrink-0 snap-start sm:w-[170px] md:w-[190px]"
			style={{ animation: `fadeUp 0.4s ease-out ${0.05 + index * 0.04}s backwards` }}
		>
			{/* Poster */}
			<div className="relative aspect-[2/3] overflow-hidden border border-rule bg-panel transition-all group-hover:-translate-y-1 group-hover:border-brand">
				{posterUrl ? (
					<Image
						src={posterUrl}
						alt={media.title}
						fill
						sizes="(min-width: 768px) 190px, 50vw"
						className="object-cover grayscale-[0.25] transition-all duration-500 group-hover:scale-[1.03] group-hover:grayscale-0"
					/>
				) : (
					<PosterFallback title={media.title} />
				)}

				{/* Score pill */}
				{media.score !== null && media.score > 0 && (
					<span className="absolute top-2 right-2 border border-rule bg-[rgba(11,11,13,0.85)] px-2 py-0.5 font-mono text-[11px] text-brand-ink tabular-nums backdrop-blur-sm">
						{media.score}
					</span>
				)}

				{/* RD + Watched badges (positioned by their own components) */}
				<RdBadge titleId={media.id} />
				<WatchedBadge titleId={media.id} mediaType={media.mediaType} />
			</div>

			{/* Title + meta below the card (not overlaid) */}
			<h4 className="mt-3 line-clamp-2 font-serif text-sm font-medium leading-tight text-ink group-hover:text-brand-ink">
				{media.title}
			</h4>
			{(media.year || media.genres.length > 0) && (
				<p className="mt-1 line-clamp-1 font-mono text-[9px] tracking-[0.18em] text-ink-faint uppercase">
					{media.year}
					{media.year && media.genres.length > 0 && " · "}
					{media.genres.slice(0, 1).join("")}
				</p>
			)}
		</Link>
	);
}
