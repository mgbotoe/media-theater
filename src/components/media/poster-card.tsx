import { Film, Tv } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ScoreBadge } from "@/components/ui/score-ring";
import { tmdbPosterUrl } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { MediaCard } from "@/types/media";
import { FavoriteButton } from "./favorite-button";
import { PosterFallback } from "./poster-fallback";
import { RdBadge } from "./rd-badge";
import { WatchedBadge } from "./watched-badge";

interface PosterCardProps {
	media: MediaCard;
	priority?: boolean;
	className?: string;
	showFavorite?: boolean;
}

export function PosterCard({
	media,
	priority = false,
	className,
	showFavorite = true,
}: PosterCardProps) {
	const posterUrl = tmdbPosterUrl(media.posterPath, "md");

	return (
		<Link href={`/title/${media.id}`} className={cn("group flex flex-col gap-2", className)}>
			<div className="relative aspect-[2/3] overflow-hidden rounded-lg shadow-poster transition-transform duration-200 group-hover:scale-[1.03]">
				{posterUrl ? (
					<Image
						src={posterUrl}
						alt={media.title}
						fill
						sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 200px"
						className="object-cover"
						priority={priority}
					/>
				) : (
					<PosterFallback title={media.title} />
				)}

				{/* Score badge — color-coded */}
				{media.score !== null && media.score > 0 && (
					<div className="absolute bottom-2 left-2">
						<ScoreBadge score={media.score} />
					</div>
				)}

				{/* RD streamable indicator */}
				<RdBadge titleId={media.id} />

				{/* Watched indicator */}
				<WatchedBadge titleId={media.id} mediaType={media.mediaType} />

				{/* Media type indicator + favorite */}
				<div className="absolute top-2 right-2 flex items-center gap-1">
					{showFavorite && <FavoriteButton media={media} size="sm" />}
					<div className="flex h-6 w-6 items-center justify-center rounded-full bg-black/60 backdrop-blur-sm">
						{media.mediaType === "tv" ? (
							<Tv className="h-3 w-3 text-accent-teal" />
						) : (
							<Film className="h-3 w-3 text-accent-gold" />
						)}
					</div>
				</div>

				{/* Hover preview — desktop only */}
				{media.overview && (
					<div className="absolute inset-0 hidden flex-col justify-end bg-gradient-to-t from-black/90 via-black/50 to-transparent p-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100 md:flex">
						<p className="line-clamp-4 text-[11px] leading-relaxed text-white/90">
							{media.overview}
						</p>
						{media.genres.length > 0 && (
							<div className="mt-1.5 flex flex-wrap gap-1">
								{media.genres.slice(0, 2).map((g) => (
									<span
										key={g}
										className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] text-white/80"
									>
										{g}
									</span>
								))}
							</div>
						)}
					</div>
				)}
			</div>

			<div className="space-y-0.5 px-0.5">
				<p className="line-clamp-2 text-sm font-medium leading-tight text-text-primary transition-colors group-hover:text-accent-red">
					{media.title}
				</p>
				{media.year && <p className="text-xs text-text-muted">{media.year}</p>}
				{media.overview && (
					<p className="line-clamp-1 text-[11px] text-text-muted md:hidden">{media.overview}</p>
				)}
			</div>
		</Link>
	);
}
