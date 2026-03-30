import Image from "next/image";
import Link from "next/link";
import { tmdbPosterUrl } from "@/lib/constants";
import type { MediaCard } from "@/types/media";
import { PosterFallback } from "./poster-fallback";
import { RdBadge } from "./rd-badge";
import { ScrollRow } from "./scroll-row";
import { WatchedBadge } from "./watched-badge";

interface ExpandingRowProps {
	items: MediaCard[];
}

export function ExpandingRow({ items }: ExpandingRowProps) {
	if (items.length === 0) return null;

	return (
		<ScrollRow className="gap-2.5 py-1 pb-3">
			{items.slice(0, 10).map((item, i) => (
				<ExpandingCard key={item.id || `expand-${i}`} media={item} index={i} />
			))}
		</ScrollRow>
	);
}

function ExpandingCard({ media, index }: { media: MediaCard; index: number }) {
	const posterUrl = tmdbPosterUrl(media.posterPath, "md");

	return (
		<Link
			href={`/title/${media.id}`}
			className="group relative h-[300px] w-[140px] flex-shrink-0 overflow-hidden rounded-[14px] transition-[width,box-shadow] duration-500 ease-[cubic-bezier(0.22,0.61,0.36,1)] sm:h-[360px] md:h-[400px] md:w-[160px] md:hover:w-[340px] md:hover:shadow-[0_16px_48px_rgba(0,0,0,0.5),0_0_24px_var(--accent-purple-glow)]"
		>
			{/* Poster image */}
			{posterUrl ? (
				<Image
					src={posterUrl}
					alt={media.title}
					fill
					sizes="(min-width: 768px) 340px, 160px"
					className="object-cover object-top transition-transform duration-600 ease-out group-hover:scale-[1.05]"
					priority={index < 3}
				/>
			) : (
				<PosterFallback title={media.title} />
			)}

			{/* RD + Watched badges */}
			<RdBadge titleId={media.id} />
			<WatchedBadge titleId={media.id} mediaType={media.mediaType} />

			{/* Collapsed state — title always visible */}
			<div className="pointer-events-none absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/85 to-transparent px-3 pt-10 pb-2.5 text-center transition-opacity duration-300 group-hover:opacity-0">
				<p className="text-xs font-semibold text-white">{media.title}</p>
			</div>

			{/* Expanded state — slides up on hover */}
			<div className="absolute bottom-0 left-0 right-0 translate-y-5 bg-gradient-to-t from-[var(--cinema-overlay-solid)] via-[var(--cinema-overlay-medium)] to-transparent px-4 pt-12 pb-5 opacity-0 transition-all duration-[400ms] ease-[cubic-bezier(0.22,0.61,0.36,1)] delay-[60ms] group-hover:translate-y-0 group-hover:opacity-100">
				<h4 className="font-heading text-[17px] font-semibold text-white">{media.title}</h4>
				{media.overview && (
					<p className="mt-1 line-clamp-2 text-xs leading-relaxed text-text-secondary">
						{media.overview}
					</p>
				)}
				<div className="mt-3 flex flex-wrap gap-1.5">
					{index === 0 && (
						<span className="rounded-full bg-accent-red px-2.5 py-0.5 text-[10px] font-semibold text-white">
							Trending #1
						</span>
					)}
					{media.genres.slice(0, 2).map((g) => (
						<span
							key={g}
							className="rounded-full border border-white/6 bg-white/6 px-2.5 py-0.5 text-[10px] font-semibold text-text-secondary"
						>
							{g}
						</span>
					))}
					{media.score !== null && media.score > 0 && (
						<span className="rounded-full border border-white/6 bg-white/6 px-2.5 py-0.5 text-[10px] font-semibold text-text-secondary">
							★ {(media.score / 10).toFixed(1)}
						</span>
					)}
				</div>
			</div>
		</Link>
	);
}
