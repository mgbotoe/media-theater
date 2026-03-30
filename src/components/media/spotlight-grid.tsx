import Image from "next/image";
import Link from "next/link";
import { tmdbPosterUrl } from "@/lib/constants";
import type { MediaCard } from "@/types/media";
import { PosterFallback } from "./poster-fallback";
import { RatingPills } from "./rating-badge";
import { RdBadge } from "./rd-badge";
import { WatchedBadge } from "./watched-badge";

interface SpotlightGridProps {
	items: MediaCard[];
}

export function SpotlightGrid({ items }: SpotlightGridProps) {
	if (items.length < 7) return null;

	const [featured, ...rest] = items;
	const small = rest.slice(0, 6);

	return (
		<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 md:grid-rows-2 md:gap-4">
			{/* Big card — spans 2 cols + 2 rows on desktop */}
			<SpotCard key={featured.id || "featured"} media={featured} big />

			{/* Small cards */}
			{small.map((item, i) => (
				<SpotCard key={item.id || `spot-${i}`} media={item} />
			))}
		</div>
	);
}

function SpotCard({ media, big = false }: { media: MediaCard; big?: boolean }) {
	const posterUrl = tmdbPosterUrl(media.posterPath, big ? "lg" : "md");

	return (
		<Link
			href={`/title/${media.id}`}
			className={`group relative overflow-hidden rounded-xl transition-all duration-[400ms] ease-[cubic-bezier(0.22,0.61,0.36,1)] hover:-translate-y-1 hover:shadow-[0_16px_48px_rgba(0,0,0,0.5)] ${big ? "col-span-2 row-span-2" : ""}`}
		>
			{/* Image */}
			<div
				className={`relative w-full overflow-hidden ${big ? "aspect-[2/3] sm:aspect-auto sm:h-full sm:min-h-[360px]" : "aspect-[2/3]"}`}
			>
				<div className="shimmer-skeleton absolute inset-0" />
				{posterUrl ? (
					<Image
						src={posterUrl}
						alt={media.title}
						fill
						sizes={big ? "(max-width: 768px) 100vw, 40vw" : "(max-width: 768px) 50vw, 20vw"}
						className="relative object-cover transition-transform duration-600 ease-[cubic-bezier(0.22,0.61,0.36,1)] group-hover:scale-[1.06]"
					/>
				) : (
					<PosterFallback title={media.title} />
				)}
			</div>

			{/* Score badge */}
			{media.score !== null && media.score > 0 && (
				<span className="absolute top-2.5 right-2.5 rounded-md bg-black/45 px-2 py-0.5 font-heading text-xs font-bold text-accent-teal backdrop-blur-xl border border-[rgba(52,209,191,0.2)]">
					{media.score}
				</span>
			)}

			{/* RD + Watched badges */}
			<RdBadge titleId={media.id} />
			<WatchedBadge titleId={media.id} mediaType={media.mediaType} />

			{/* Always-visible title (small cards) — fades on hover */}
			{!big && (
				<div className="pointer-events-none absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-3.5 pt-8 pb-2.5 transition-opacity duration-300 group-hover:opacity-0">
					<p className="text-[13px] font-semibold text-white">{media.title}</p>
				</div>
			)}

			{/* Hover overlay — glass with details */}
			<div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[var(--cinema-overlay-heavy)] via-[var(--cinema-overlay-light)] to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100 md:p-5">
				<h4 className={`font-heading font-semibold text-white ${big ? "text-lg" : "text-[15px]"}`}>
					{media.title}
				</h4>
				<p className="mt-0.5 text-[11px] text-text-muted">
					{media.year}
					{media.genres.length > 0 && ` · ${media.genres.slice(0, 2).join(", ")}`}
				</p>
				{media.ratings && media.ratings.length > 0 && (
					<RatingPills ratings={media.ratings} className="mt-1.5" />
				)}
				{big && media.overview && (
					<p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-text-secondary">
						{media.overview}
					</p>
				)}
			</div>
		</Link>
	);
}
