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

/**
 * Editorial spotlight grid — 1 big featured card (2x2) + 6 small companion cards.
 * Preserves the hierarchical magazine layout while retokenizing to canonical:
 * sharp corners (was rounded-xl), no shadow glow (was 48px drop+brand glow),
 * grayscale-hover (matches rest of app), mono meta (was text-white font-heading).
 */
export function SpotlightGrid({ items }: SpotlightGridProps) {
	// Render gracefully with as few as 5 items (1 big + 4 small). Prior threshold of 9
	// was hiding the whole Trending section when the user had watched enough of the top 20.
	if (items.length < 5) return null;

	const [featured, ...rest] = items;
	const small = rest.slice(0, 8);

	return (
		<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6 md:grid-rows-2 md:gap-4">
			{/* Featured — spans 2 cols + 2 rows on desktop */}
			<SpotCard key={featured.id || "featured"} media={featured} big />

			{/* Small companion cards — 8 fill the remaining 4 cols × 2 rows */}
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
			className={`group relative overflow-hidden border border-rule bg-panel transition-all duration-[400ms] ease-out hover:-translate-y-1 hover:border-brand ${
				big ? "col-span-2 row-span-2" : ""
			}`}
		>
			{/* Image */}
			<div
				className={`relative w-full overflow-hidden ${
					big ? "aspect-[2/3] sm:aspect-auto sm:h-full sm:min-h-[320px]" : "aspect-[2/3]"
				}`}
			>
				{posterUrl ? (
					<Image
						src={posterUrl}
						alt={media.title}
						fill
						sizes={big ? "(max-width: 768px) 100vw, 40vw" : "(max-width: 768px) 50vw, 20vw"}
						className="relative object-cover grayscale-[0.2] transition-all duration-500 ease-out group-hover:scale-[1.04] group-hover:grayscale-0"
					/>
				) : (
					<PosterFallback title={media.title} />
				)}
			</div>

			{/* Score pill — canonical */}
			{media.score !== null && media.score > 0 && (
				<span className="absolute top-2.5 right-2.5 border border-rule bg-[rgba(11,11,13,0.85)] px-2 py-0.5 font-mono text-[11px] text-brand-ink tabular-nums backdrop-blur-sm">
					{media.score}
				</span>
			)}

			{/* RD + Watched badges */}
			<RdBadge titleId={media.id} />
			<WatchedBadge titleId={media.id} mediaType={media.mediaType} />

			{/* Always-visible title (small cards only) — fades on hover */}
			{!big && (
				<div
					className="pointer-events-none absolute right-0 bottom-0 left-0 px-3 pt-8 pb-2.5 transition-opacity duration-300 group-hover:opacity-0"
					style={{
						background:
							"linear-gradient(to top, rgba(11,11,13,0.9) 0%, rgba(11,11,13,0.4) 60%, transparent 100%)",
					}}
				>
					<p className="line-clamp-1 font-serif text-sm font-medium text-ink">{media.title}</p>
				</div>
			)}

			{/* Hover overlay — editorial glass with canonical meta */}
			<div
				className="absolute inset-0 flex flex-col justify-end p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100 md:p-5"
				style={{
					background:
						"linear-gradient(to top, rgba(11,11,13,0.92) 0%, rgba(11,11,13,0.55) 55%, transparent 100%)",
				}}
			>
				<h4
					className={`font-serif font-medium leading-tight text-ink ${
						big ? "text-xl md:text-2xl" : "text-[15px]"
					}`}
				>
					{media.title}
				</h4>
				<p className="mt-1.5 font-mono text-[10px] tracking-[0.18em] text-ink-faint uppercase">
					{media.year}
					{media.genres.length > 0 && ` · ${media.genres.slice(0, 2).join(" · ")}`}
				</p>
				{media.ratings && media.ratings.length > 0 && (
					<RatingPills ratings={media.ratings} className="mt-2" />
				)}
				{big && media.overview && (
					<p className="mt-2.5 line-clamp-2 font-serif text-[13px] italic leading-relaxed text-ink-dim">
						{media.overview}
					</p>
				)}
			</div>
		</Link>
	);
}
