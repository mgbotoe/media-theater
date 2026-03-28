import { Film } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { tmdbPosterUrl } from "@/lib/constants";
import type { RankedTitle } from "./types";

interface TopMoviesProps {
	movies: RankedTitle[];
}

export function TopMovies({ movies }: TopMoviesProps) {
	if (movies.length === 0) {
		return (
			<section>
				<h3 className="mb-3 font-heading text-sm font-bold uppercase tracking-wider text-text-primary">
					Top Movies
				</h3>
				<p className="text-sm text-text-muted">No movies watched this year.</p>
			</section>
		);
	}

	return (
		<section>
			<h3 className="mb-3 font-heading text-sm font-bold uppercase tracking-wider text-text-primary">
				Top Movies
			</h3>
			<div className="flex gap-3 overflow-x-auto pb-2 lg:grid lg:grid-cols-5">
				{movies.map((movie, i) => {
					const posterUrl = tmdbPosterUrl(movie.posterPath, "sm");
					return (
						<Link
							key={movie.titleId}
							href={`/title/${movie.titleId}`}
							className="w-28 flex-shrink-0 lg:w-auto"
						>
							<div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-surface-raised">
								{posterUrl ? (
									<Image
										src={posterUrl}
										alt={movie.title}
										fill
										sizes="112px"
										className="object-cover"
									/>
								) : (
									<div className="flex h-full items-center justify-center">
										<Film className="h-8 w-8 text-text-muted" />
									</div>
								)}
								<div className="absolute top-0 left-0 flex h-6 w-6 items-center justify-center rounded-br-lg bg-accent-red text-xs font-bold text-white">
									{i + 1}
								</div>
								{movie.playCount > 1 && (
									<div className="absolute top-0 right-0 rounded-bl-lg bg-black/60 px-1.5 py-0.5 text-[10px] font-bold text-white">
										{movie.playCount}x
									</div>
								)}
							</div>
							<p className="mt-1 truncate text-xs font-medium text-text-primary">{movie.title}</p>
						</Link>
					);
				})}
			</div>
		</section>
	);
}
