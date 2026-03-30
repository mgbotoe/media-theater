import Image from "next/image";
import Link from "next/link";
import { tmdbBackdropUrl } from "@/lib/constants";
import type { MediaCard } from "@/types/media";
import { RdBadge } from "./rd-badge";
import { ScrollRow } from "./scroll-row";
import { WatchedBadge } from "./watched-badge";

interface CinematicRowProps {
	items: MediaCard[];
}

/**
 * Wide 16:9 backdrop cards with title overlaid — cinematic feel for trending content.
 */
export function CinematicRow({ items }: CinematicRowProps) {
	if (items.length === 0) return null;

	return (
		<ScrollRow className="gap-3 py-1 pb-3">
			{items.slice(0, 10).map((item, i) => (
				<CinematicCard key={item.id || `cine-${i}`} media={item} rank={i + 1} />
			))}
		</ScrollRow>
	);
}

function CinematicCard({ media, rank }: { media: MediaCard; rank: number }) {
	const backdrop = tmdbBackdropUrl(media.backdropPath ?? null, "lg");

	return (
		<Link
			href={`/title/${media.id}`}
			className="group relative aspect-video w-[300px] flex-shrink-0 overflow-hidden rounded-xl sm:w-[360px] md:w-[400px]"
		>
			{/* Backdrop image */}
			{backdrop ? (
				<Image
					src={backdrop}
					alt={media.title}
					fill
					sizes="400px"
					className="object-cover transition-transform duration-[6s] ease-out group-hover:scale-[1.06]"
					priority={rank <= 3}
				/>
			) : (
				<div className="absolute inset-0 bg-surface" />
			)}

			{/* Bottom gradient */}
			<div className="absolute inset-0 bg-gradient-to-t from-[var(--cinema-overlay-heavy)] via-[var(--cinema-overlay-subtle)] to-transparent" />

			{/* Subtle top gradient for badges */}
			<div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/40 to-transparent" />

			{/* Trend rank badge */}
			{rank <= 3 && (
				<span className="absolute top-2.5 left-2.5 rounded-md bg-accent-red px-2 py-0.5 text-[10px] font-bold text-white shadow-[0_2px_8px_var(--accent-red-glow)]">
					#{rank} Trending
				</span>
			)}

			{/* RD + Watched */}
			<RdBadge titleId={media.id} />
			<WatchedBadge titleId={media.id} mediaType={media.mediaType} />

			{/* Overlaid title + metadata */}
			<div className="absolute bottom-0 left-0 right-0 p-3.5 md:p-4">
				<h4 className="font-heading text-[15px] font-semibold leading-tight text-white md:text-[17px]">
					{media.title}
				</h4>
				<div className="mt-1.5 flex flex-wrap items-center gap-1.5">
					{media.score !== null && media.score > 0 && (
						<span className="rounded-md border border-[rgba(52,209,191,0.2)] bg-black/40 px-1.5 py-0.5 text-[10px] font-bold text-accent-teal backdrop-blur-sm">
							★ {(media.score / 10).toFixed(1)}
						</span>
					)}
					{media.genres.slice(0, 2).map((g) => (
						<span
							key={g}
							className="rounded-full border border-white/8 bg-white/8 px-2 py-0.5 text-[10px] font-medium text-text-secondary backdrop-blur-sm"
						>
							{g}
						</span>
					))}
					{media.year && <span className="text-[10px] text-text-muted">{media.year}</span>}
				</div>
			</div>

			{/* Hover glow */}
			<div className="pointer-events-none absolute inset-0 rounded-xl opacity-0 shadow-[inset_0_0_0_1px_rgba(168,85,247,0.15)] transition-opacity duration-300 group-hover:opacity-100" />
		</Link>
	);
}
