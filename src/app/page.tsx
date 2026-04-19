import { AmbientSection } from "@/components/media/ambient-section";
import { FeaturedPick } from "@/components/media/featured-pick";
import { HeroBanner } from "@/components/media/hero-banner";
import { HomeContinueWatching } from "@/components/media/home-continue-watching";
import { HomePersonalized } from "@/components/media/home-personalized";
import { HomeRdWrapper } from "@/components/media/home-rd-wrapper";
import { MoodPicks } from "@/components/media/mood-picks";
import { SectionHeader } from "@/components/media/section-header";
import { WatchedCardRow } from "@/components/media/watched-filter";
import { AnimateIn } from "@/components/ui/animate-in";
import { getServerCommunityPicks } from "@/lib/community-picks-server";
import { GENRES, tmdbBackdropUrl } from "@/lib/constants";
import { movieToCard, tvToCard } from "@/lib/enrich";
import { getMediaByTmdbId } from "@/lib/mdblist";
import { getSeasonalConfig } from "@/lib/seasonal-picks";
import {
	getMovieCredits,
	getMovieDetails,
	getTitleImages,
	getTitleVideos,
	getTrendingMovies,
	getTrendingTv,
} from "@/lib/tmdb";
import { discoverAnimeTv, discoverMovies, discoverTv } from "@/lib/tmdb-discover";
import { getTraktBoxOffice } from "@/lib/trakt";
import { slugify } from "@/lib/utils";

export const revalidate = 900; // 15 minutes — must be literal for Next.js 16 (matches CACHE_HOMEPAGE)

export default async function HomePage() {
	// Date range for "New This Week" — last 7 days
	const today = new Date();
	const weekAgo = new Date(today);
	weekAgo.setDate(weekAgo.getDate() - 7);
	const toDateStr = today.toISOString().slice(0, 10);
	const fromDateStr = weekAgo.toISOString().slice(0, 10);

	const seasonal = getSeasonalConfig();

	const [
		trendingMovies,
		trendingTv,
		boxOffice,
		newThisWeekMovies,
		newThisWeekTv,
		seasonalMovies,
		trendingAnime,
		communityCards,
	] = await Promise.all([
		getTrendingMovies("week"),
		getTrendingTv("week"),
		getTraktBoxOffice().catch(() => []),
		discoverMovies({
			releaseDateGte: fromDateStr,
			releaseDateLte: toDateStr,
			sortBy: "popularity.desc",
		}),
		discoverTv({ airDateGte: fromDateStr, airDateLte: toDateStr, sortBy: "popularity.desc" }),
		seasonal
			? discoverMovies({
					withGenres: seasonal.genres,
					sortBy: "popularity.desc",
					voteAverageGte: seasonal.minRating,
					voteCountGte: 200,
				}).catch(() => null)
			: Promise.resolve(null),
		discoverAnimeTv({ sortBy: "popularity.desc", voteCountGte: 100 }).catch(() => null),
		getServerCommunityPicks().catch(() => []),
	]);

	// Enrich all hero candidates so the client can pick the first unwatched one
	const heroPool = trendingMovies.results.slice(0, 8);
	const heroData = await Promise.all(
		heroPool.map(async (movie) => {
			const [mdb, details, images, videos, credits] = await Promise.all([
				getMediaByTmdbId("movie", movie.id).catch(() => null),
				getMovieDetails(movie.id).catch(() => null),
				getTitleImages("movie", movie.id).catch(() => null),
				getTitleVideos("movie", movie.id).catch(() => null),
				getMovieCredits(movie.id).catch(() => null),
			]);
			const logo = images?.logos
				?.filter((l) => l.iso_639_1 === "en" || l.iso_639_1 === null)
				.sort((a, b) => b.vote_average - a.vote_average)[0];
			const runtime = details?.runtime ?? null;
			const h = runtime ? Math.floor(runtime / 60) : 0;
			const m = runtime ? runtime % 60 : 0;
			// Pick a YouTube trailer (prefer Trailer type, then Teaser, then any)
			const youtubeVideos = (videos?.results ?? []).filter((v) => v.site === "YouTube");
			const trailer =
				youtubeVideos.find((v) => v.type === "Trailer" && v.official) ||
				youtubeVideos.find((v) => v.type === "Trailer") ||
				youtubeVideos.find((v) => v.type === "Teaser") ||
				youtubeVideos[0];
			return {
				titleId: slugify("movie", movie.id),
				title: movie.title,
				overview: movie.overview,
				backdropUrl: tmdbBackdropUrl(movie.backdrop_path ?? null, "lg"),
				releaseYear: movie.release_date?.slice(0, 4) ?? null,
				runtime: runtime ? (h > 0 ? `${h}h ${m}m` : `${m}m`) : null,
				genreNames: (movie.genre_ids ?? [])
					.slice(0, 3)
					.map((id) => GENRES[id])
					.filter(Boolean),
				ratings: mdb?.ratings ?? [],
				logoUrl: logo ? `https://image.tmdb.org/t/p/w500${logo.file_path}` : null,
				trailerUrl: trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null,
				directors: (credits?.crew ?? [])
					.filter((c) => c.job === "Director")
					.slice(0, 2)
					.map((c) => ({ id: c.id, name: c.name })),
			};
		}),
	);

	// Fetch more than displayed — client-side watched filtering will reduce the count
	const trendingCards = trendingMovies.results.slice(0, 20).map(movieToCard);
	const tvCards = trendingTv.results.slice(0, 20).map(tvToCard);

	// Merge movies + TV released this week, sorted by popularity
	const newThisWeekCards = [
		...newThisWeekMovies.results.map(movieToCard),
		...newThisWeekTv.results.map(tvToCard),
	]
		.sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
		.slice(0, 20);

	const seasonalCards = seasonalMovies?.results.slice(0, 20).map(movieToCard) ?? [];
	const animeCards = trendingAnime?.results.slice(0, 20).map(tvToCard) ?? [];

	// Box office — enrich with TMDB poster data (batch fetches in parallel)
	const boxOfficeSlice = boxOffice.slice(0, 10);
	const existingMovies = trendingMovies.results;
	const boxOfficeCards: import("@/types/media").MediaCard[] = await Promise.all(
		boxOfficeSlice.map(async (item) => {
			const tmdbId = item.movie.ids.tmdb;
			const existing = existingMovies.find((m) => m.id === tmdbId);
			if (existing) {
				return movieToCard(existing);
			}
			try {
				const details = await getMovieDetails(tmdbId);
				const usCert = details.release_dates?.results
					.find((r) => r.iso_3166_1 === "US")
					?.release_dates.find((rd) => rd.certification)?.certification;
				return {
					id: slugify("movie", tmdbId),
					title: details.title,
					posterPath: details.poster_path,
					year: details.release_date ? Number(details.release_date.slice(0, 4)) : item.movie.year,
					mediaType: "movie" as const,
					score: details.vote_average ? Math.round(details.vote_average * 10) : null,
					genres: details.genres.map((g) => g.name),
					certification: usCert || null,
				};
			} catch {
				return {
					id: slugify("movie", tmdbId),
					title: item.movie.title,
					posterPath: null,
					year: item.movie.year,
					mediaType: "movie" as const,
					score: null,
					genres: [],
				};
			}
		}),
	);

	const featuredSource = trendingMovies.results.find((m) => m.backdrop_path && m.vote_average >= 7);
	const featuredCard = featuredSource ? movieToCard(featuredSource) : null;
	const featuredBackdrop = featuredSource?.backdrop_path ?? null;

	const trendingAmbient = trendingCards[0]?.posterPath
		? `https://image.tmdb.org/t/p/w185${trendingCards[0].posterPath}`
		: null;

	const allItems = [
		...trendingCards,
		...newThisWeekCards,
		...tvCards,
		...seasonalCards,
		...animeCards,
		...(featuredCard ? [featuredCard] : []),
	];

	return (
		<HomeRdWrapper items={allItems}>
			<div className="-mt-14 pb-8">
				{/* ── HERO — client component picks first unwatched from pool ── */}
				<HeroBanner candidates={heroData} />

				{/* ── CONTINUE WATCHING + PICK BACK UP (Trakt progress) ── */}
				<HomeContinueWatching />

				{/* ── MOOD QUICK-PICKS ── */}
				<div className="mx-auto max-w-[1400px] px-4 pt-6 md:px-12 md:pt-8">
					<MoodPicks />
				</div>

				{/* ── TRENDING NOW — spotlight grid with ambient bg ── */}
				<AnimateIn>
					<section className="relative mt-8 overflow-hidden py-12 md:mt-10 md:py-16">
						{trendingAmbient && (
							<>
								<div
									className="absolute inset-[-40px] bg-cover bg-center opacity-50 blur-[50px] brightness-[0.3] saturate-[1.4]"
									style={{ backgroundImage: `url(${trendingAmbient})` }}
								/>
								<div
									className="absolute inset-0"
									style={{
										background: [
											"linear-gradient(to bottom, var(--background) 0%, transparent 20%, transparent 80%, var(--background) 100%)",
											"linear-gradient(to right, var(--background) 0%, transparent 10%, transparent 90%, var(--background) 100%)",
										].join(", "),
									}}
								/>
							</>
						)}
						<div className="relative z-10 mx-auto max-w-[1400px] px-4 md:px-12">
							<SectionHeader title="Trending Now" icon="↗" seeAllHref="/search?type=movie" />
							<WatchedCardRow items={trendingCards} variant="spotlight" minItems={7} />
						</div>
					</section>
				</AnimateIn>

				{/* ── "New This Week" — released in the last 7 days ── */}
				{newThisWeekCards.length >= 3 && (
					<AnimateIn className="mx-auto mt-8 max-w-[1400px] px-4 md:mt-10 md:px-12">
						<WatchedCardRow
							items={newThisWeekCards}
							minItems={3}
							title="New This Week"
							icon="🆕"
							seeAllHref="/search"
						/>
					</AnimateIn>
				)}

				{/* ── SEASONAL PICKS ── */}
				{seasonal && seasonalCards.length >= 3 && (
					<AnimateIn className="mx-auto mt-8 max-w-[1400px] px-4 md:mt-10 md:px-12">
						<WatchedCardRow
							items={seasonalCards}
							minItems={3}
							title={seasonal.title}
							icon={seasonal.icon}
							seeAllHref={`/search?type=movie&genre=${seasonal.genres.split(",")[0]}`}
						/>
					</AnimateIn>
				)}

				{/* ── TRENDING ANIME ── */}
				{animeCards.length >= 3 && (
					<AnimateIn className="mx-auto mt-8 max-w-[1400px] px-4 md:mt-10 md:px-12">
						<WatchedCardRow
							items={animeCards}
							minItems={3}
							title="Trending Anime"
							icon="⚔️"
							seeAllHref="/search?type=anime"
						/>
					</AnimateIn>
				)}

				{/* ── FEATURED PICK ── */}
				{featuredCard && (
					<AnimateIn>
						<FeaturedPick media={featuredCard} backdropPath={featuredBackdrop} />
					</AnimateIn>
				)}

				{/* ── "Popular TV Shows" — expanding cards ── */}
				<AnimateIn>
					<div className="section-band mt-8 md:mt-10">
						<div className="mx-auto max-w-[1400px] px-4 md:px-12">
							<WatchedCardRow
								items={tvCards}
								minItems={3}
								variant="expanding"
								title="Popular TV Shows"
								icon="▶"
								seeAllHref="/search?type=tv"
							/>
						</div>
					</div>
				</AnimateIn>

				{/* ── PERSONALIZED ── */}
				<AnimateIn className="mx-auto mt-8 max-w-[1400px] px-4 md:mt-10 md:px-12">
					<HomePersonalized communityCards={communityCards} />
				</AnimateIn>

				{/* ── BOX OFFICE ── */}
				{boxOfficeCards.length > 0 && (
					<AnimateIn>
						<AmbientSection
							posterPath={boxOfficeCards[0]?.posterPath}
							className="mt-8 py-10 md:mt-10 md:py-12"
						>
							<div className="mx-auto max-w-[1400px] px-4 md:px-12">
								<WatchedCardRow title="Box Office This Week" items={boxOfficeCards} icon="💰" />
							</div>
						</AmbientSection>
					</AnimateIn>
				)}
			</div>
		</HomeRdWrapper>
	);
}
