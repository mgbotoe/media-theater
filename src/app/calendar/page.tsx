import { Calendar, Tv } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PosterFallback } from "@/components/media/poster-fallback";
import { Badge } from "@/components/ui/badge";
import { tmdbPosterUrl } from "@/lib/constants";
import { getOnTheAirTv, getTvDetails, getTvSeasonDetails } from "@/lib/tmdb";
import { slugify } from "@/lib/utils";
import type { TmdbEpisode } from "@/types/tmdb";

export const metadata: Metadata = {
	title: "Episode Calendar",
	description: "Upcoming episodes from popular TV shows",
};

export const dynamic = "force-dynamic";

interface UpcomingEpisode {
	showId: number;
	showName: string;
	posterPath: string | null;
	episode: TmdbEpisode;
	airDate: Date;
}

export default async function CalendarPage() {
	const onTheAir = await getOnTheAirTv();

	// Fetch next episodes for the top 15 airing shows
	const shows = onTheAir.results.slice(0, 15);
	const upcomingEpisodes: UpcomingEpisode[] = [];

	const results = await Promise.all(
		shows.map(async (show) => {
			try {
				const details = await getTvDetails(show.id);
				if (!details.number_of_seasons) return [];

				const season = await getTvSeasonDetails(show.id, details.number_of_seasons);
				const nowStr = new Date().toISOString().split("T")[0];
				const twoWeeksStr = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
					.toISOString()
					.split("T")[0];

				return season.episodes
					.filter((ep) => {
						if (!ep.air_date) return false;
						// String comparison — ISO dates sort lexicographically
						return ep.air_date >= nowStr && ep.air_date <= twoWeeksStr;
					})
					.map((ep) => ({
						showId: show.id,
						showName: show.name,
						posterPath: show.poster_path,
						episode: ep,
						airDate: new Date(`${ep.air_date!}T00:00:00`),
					}));
			} catch {
				return [];
			}
		}),
	);

	for (const group of results) {
		upcomingEpisodes.push(...group);
	}

	upcomingEpisodes.sort((a, b) => a.airDate.getTime() - b.airDate.getTime());

	// Group by date
	const grouped = new Map<string, UpcomingEpisode[]>();
	for (const ep of upcomingEpisodes) {
		const dateKey = ep.airDate.toISOString().split("T")[0];
		const existing = grouped.get(dateKey) || [];
		existing.push(ep);
		grouped.set(dateKey, existing);
	}

	const today = new Date().toISOString().split("T")[0];

	return (
		<div className="mx-auto max-w-7xl px-4 py-6 md:px-8">
			<div className="mb-6 flex items-center gap-3">
				<Calendar className="h-6 w-6 text-accent-teal" />
				<h1 className="font-heading text-2xl font-bold text-text-primary">Episode Calendar</h1>
			</div>

			{upcomingEpisodes.length === 0 ? (
				<div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
					<Tv className="h-12 w-12 text-text-muted" />
					<h2 className="font-heading text-xl font-bold text-text-primary">No upcoming episodes</h2>
					<p className="max-w-md text-text-secondary">
						Check back soon — this shows episodes airing in the next two weeks.
					</p>
					<Link
						href="/search?type=tv"
						className="mt-2 inline-flex items-center gap-2 rounded-lg bg-surface-raised px-4 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-border"
					>
						Browse TV Shows
					</Link>
				</div>
			) : (
				<div className="space-y-8">
					{Array.from(grouped.entries()).map(([dateKey, episodes]) => {
						const date = new Date(dateKey);
						const isToday = dateKey === today;
						const dayLabel = isToday
							? "Today"
							: date.toLocaleDateString("en-US", {
									weekday: "long",
									month: "short",
									day: "numeric",
								});

						return (
							<section key={dateKey}>
								<div className="mb-3 flex items-center gap-2">
									<h2 className="font-heading text-lg font-bold text-text-primary">{dayLabel}</h2>
									{isToday && <Badge variant="accent">Live</Badge>}
								</div>

								<div className="space-y-3">
									{episodes.map((ep) => {
										const posterUrl = tmdbPosterUrl(ep.posterPath, "sm");
										return (
											<Link
												key={`${ep.showId}-${ep.episode.season_number}-${ep.episode.episode_number}`}
												href={`/title/${slugify("tv", ep.showId)}`}
												className="group flex gap-4 rounded-xl border border-border bg-surface p-4 transition-all hover:border-border-hover hover:shadow-md"
											>
												<div className="w-[60px] flex-shrink-0 overflow-hidden rounded-lg">
													{posterUrl ? (
														<Image
															src={posterUrl}
															alt={ep.showName}
															width={60}
															height={90}
															className="w-full"
														/>
													) : (
														<PosterFallback title={ep.showName} />
													)}
												</div>
												<div className="flex-1">
													<h3 className="font-heading text-sm font-bold text-text-primary group-hover:text-accent-teal">
														{ep.showName}
													</h3>
													<p className="text-xs text-text-muted">
														S{ep.episode.season_number}E{ep.episode.episode_number}
														{ep.episode.name && ` — ${ep.episode.name}`}
													</p>
													{ep.episode.overview && (
														<p className="mt-1 line-clamp-2 text-xs text-text-secondary">
															{ep.episode.overview}
														</p>
													)}
													{ep.episode.runtime && (
														<span className="mt-1 inline-block text-[10px] text-text-muted">
															{ep.episode.runtime}min
														</span>
													)}
												</div>
											</Link>
										);
									})}
								</div>
							</section>
						);
					})}
				</div>
			)}
		</div>
	);
}
