import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { tmdbBackdropUrl } from "@/lib/constants";
import { formatRuntime } from "@/lib/utils";
import type { MediaTitle } from "@/types/media";

interface BackdropHeroProps {
	title: MediaTitle;
}

export function BackdropHero({ title }: BackdropHeroProps) {
	const backdropUrl = tmdbBackdropUrl(title.backdropPath, "lg");

	return (
		<div className="relative w-full">
			{/* Backdrop image */}
			<div className="relative aspect-[16/7] w-full overflow-hidden sm:aspect-[21/9]">
				{backdropUrl ? (
					<Image
						src={backdropUrl}
						alt={title.title}
						fill
						sizes="100vw"
						className="object-cover object-top"
						priority
					/>
				) : (
					<div className="h-full w-full bg-gradient-to-br from-accent-purple/20 via-surface to-accent-red/20" />
				)}

				{/* Gradient overlay */}
				<div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
				<div className="absolute inset-0 bg-gradient-to-r from-background/80 via-transparent to-transparent" />
			</div>

			{/* Title info — offset left on desktop to leave room for poster */}
			<div className="absolute bottom-0 left-0 right-0 px-4 pb-6 md:px-8">
				<div className="mx-auto max-w-7xl md:pl-[280px] lg:pl-[300px]">
					{title.tagline && (
						<p className="mb-2 text-sm italic text-text-secondary">{title.tagline}</p>
					)}
					<h1 className="mb-2 font-heading text-3xl font-bold text-text-primary md:text-5xl">
						{title.title}
					</h1>

					<div className="flex flex-wrap items-center gap-2 text-sm text-text-secondary">
						{title.year && <span>{title.year}</span>}
						{title.runtime && (
							<>
								<span className="text-text-muted">·</span>
								<span>{formatRuntime(title.runtime)}</span>
							</>
						)}
						{title.certification && (
							<>
								<span className="text-text-muted">·</span>
								<Badge variant="outline">{title.certification}</Badge>
							</>
						)}
						{title.mediaType === "tv" && (
							<>
								<span className="text-text-muted">·</span>
								<Badge variant="accent">TV Series</Badge>
							</>
						)}
					</div>

					{title.genres.length > 0 && (
						<div className="mt-3 flex flex-wrap gap-1.5">
							{title.genres.map((genre) => (
								<Badge key={genre}>{genre}</Badge>
							))}
						</div>
					)}
				</div>
			</div>
		</div>
	);
}
