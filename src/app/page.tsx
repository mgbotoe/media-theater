import { Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { BecauseYouWatched } from "@/components/media/because-you-watched";
import { CommunityPicks } from "@/components/media/community-picks";
import { FilteredPosterRow } from "@/components/media/filtered-poster-row";
import { PosterRow } from "@/components/media/poster-row";
import { Badge } from "@/components/ui/badge";
import { ScoreRing } from "@/components/ui/score-ring";
import { tmdbBackdropUrl } from "@/lib/constants";
import { movieToCard, tvToCard } from "@/lib/enrich";
import {
	getNowPlayingMovies,
	getTopRatedMovies,
	getTopRatedTv,
	getTrendingMovies,
	getTrendingTv,
	getUpcomingMovies,
} from "@/lib/tmdb";
import { discoverMovies, discoverTv } from "@/lib/tmdb-discover";
import { slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
	const [
		trendingMovies,
		trendingTv,
		nowPlaying,
		topRatedMovies,
		topRatedTv,
		upcoming,
		actionMovies,
		sciFiMovies,
		dramaMovies,
		animeTv,
		hiddenGems,
	] = await Promise.all([
		getTrendingMovies("week"),
		getTrendingTv("week"),
		getNowPlayingMovies(),
		getTopRatedMovies(),
		getTopRatedTv(),
		getUpcomingMovies(),
		discoverMovies({ withGenres: "28", sortBy: "popularity.desc" }),
		discoverMovies({ withGenres: "878", sortBy: "popularity.desc" }),
		discoverMovies({ withGenres: "18", sortBy: "vote_average.desc", voteAverageGte: 7 }),
		discoverTv({ withGenres: "16", sortBy: "popularity.desc" }),
		discoverMovies({
			sortBy: "vote_average.desc",
			voteAverageGte: 7.5,
			voteCountGte: 50,
			voteCountLte: 500,
		}),
	]);

	// Randomize hero from top 5 trending
	const heroIndex = Math.floor(Math.random() * Math.min(5, trendingMovies.results.length));
	const hero = trendingMovies.results[heroIndex];
	const heroBackdrop = tmdbBackdropUrl(hero?.backdrop_path ?? null, "original");

	// Build card arrays — exclude hero from trending row
	const trendingCards = trendingMovies.results
		.filter((m) => m.id !== hero?.id)
		.slice(0, 20)
		.map(movieToCard);
	const tvCards = trendingTv.results.slice(0, 20).map(tvToCard);
	const newReleaseCards = nowPlaying.results.slice(0, 20).map(movieToCard);
	const topMovieCards = topRatedMovies.results.slice(0, 20).map(movieToCard);
	const topTvCards = topRatedTv.results.slice(0, 20).map(tvToCard);
	const upcomingCards = upcoming.results.slice(0, 20).map(movieToCard);
	const actionCards = actionMovies.results.slice(0, 20).map(movieToCard);
	const sciFiCards = sciFiMovies.results.slice(0, 20).map(movieToCard);
	const dramaCards = dramaMovies.results.slice(0, 20).map(movieToCard);
	const animeCards = animeTv.results.slice(0, 20).map(tvToCard);
	const hiddenGemCards = hiddenGems.results.slice(0, 20).map(movieToCard);

	// Critics' Picks — high-scoring trending (derived from trendingCards to avoid hero duplication)
	const criticsCards = trendingCards.filter((c) => (c.score ?? 0) >= 75);

	return (
		<div className="space-y-8 pb-8">
			{/* Hero Banner */}
			{hero && (
				<Link href={`/title/${slugify("movie", hero.id)}`} className="group relative block w-full">
					<div className="relative aspect-[16/7] w-full overflow-hidden sm:aspect-[21/9]">
						{heroBackdrop ? (
							<Image
								src={heroBackdrop}
								alt={hero.title}
								fill
								sizes="100vw"
								className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
								priority
							/>
						) : (
							<div className="h-full w-full bg-gradient-to-br from-accent-purple/20 via-surface to-accent-red/20" />
						)}

						<div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
						<div className="absolute inset-0 bg-gradient-to-r from-background/70 via-transparent to-transparent" />
					</div>

					<div className="absolute bottom-0 left-0 right-0 px-4 pb-8 md:px-8">
						<div className="mx-auto max-w-7xl">
							<Badge variant="accent" className="mb-2">
								Trending
							</Badge>
							<h1 className="mb-2 font-heading text-3xl font-bold text-text-primary md:text-5xl">
								{hero.title}
							</h1>
							<p className="line-clamp-2 max-w-2xl text-sm text-text-secondary md:text-base">
								{hero.overview}
							</p>
							<div className="mt-4 flex items-center gap-3">
								<span className="inline-flex items-center gap-2 rounded-lg bg-accent-red px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition-all group-hover:bg-accent-red/90 group-hover:shadow-accent-red/25">
									<Play className="h-4 w-4 fill-current" />
									View Details
								</span>
								{hero.vote_average > 0 && (
									<ScoreRing score={Math.round(hero.vote_average * 10)} size="sm" />
								)}
							</div>
						</div>
					</div>
				</Link>
			)}

			{/* Content Rows */}
			<div className="mx-auto max-w-7xl space-y-8">
				{/* Personalized */}
				<BecauseYouWatched />
				<CommunityPicks />

				{/* What's happening now */}
				<FilteredPosterRow
					title="Trending Movies"
					items={trendingCards}
					seeAllHref="/search?type=movie"
				/>
				<FilteredPosterRow
					title="Popular TV Shows"
					items={tvCards}
					seeAllHref="/search?type=tv"
				/>
				<FilteredPosterRow
					title="New Releases"
					items={newReleaseCards}
					seeAllHref="/search?type=movie"
				/>

				{/* Quality picks */}
				<FilteredPosterRow
					title="Top Rated Movies"
					items={topMovieCards}
					seeAllHref="/search?type=movie"
				/>
				<FilteredPosterRow
					title="Top Rated TV"
					items={topTvCards}
					seeAllHref="/search?type=tv"
				/>
				<FilteredPosterRow title="Critics' Picks" items={criticsCards} />

				{/* Genre rows */}
				<FilteredPosterRow
					title="Action & Thriller"
					items={actionCards}
					seeAllHref="/search?type=movie&genre=28"
				/>
				<FilteredPosterRow
					title="Sci-Fi & Fantasy"
					items={sciFiCards}
					seeAllHref="/search?type=movie&genre=878"
				/>
				<FilteredPosterRow
					title="Drama"
					items={dramaCards}
					seeAllHref="/search?type=movie&genre=18"
				/>
				<FilteredPosterRow
					title="Animation & Anime"
					items={animeCards}
					seeAllHref="/search?type=tv"
				/>

				{/* Discovery */}
				<FilteredPosterRow title="Hidden Gems" items={hiddenGemCards} />

				{/* Forward-looking */}
				<FilteredPosterRow
					title="Coming Soon"
					items={upcomingCards}
					minItems={1}
				/>
			</div>
		</div>
	);
}
