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
import { GENRES, tmdbBackdropUrl } from "@/lib/constants";
import { movieToCard, tvToCard } from "@/lib/enrich";
import { getMediaByTmdbId } from "@/lib/mdblist";
import {
	getMovieDetails,
	getNowPlayingMovies,
	getTitleImages,
	getTrendingMovies,
	getTrendingTv,
} from "@/lib/tmdb";
import { discoverMovies, discoverTv } from "@/lib/tmdb-discover";
import { getTraktBoxOffice } from "@/lib/trakt";
import { CACHE_HOMEPAGE } from "@/lib/config";
import { slugify } from "@/lib/utils";

export const revalidate = CACHE_HOMEPAGE;

export default async function HomePage() {
	// Date range for "New This Week" — last 7 days
	const today = new Date();
	const weekAgo = new Date(today);
	weekAgo.setDate(weekAgo.getDate() - 7);
	const toDateStr = today.toISOString().slice(0, 10);
	const fromDateStr = weekAgo.toISOString().slice(0, 10);

	const [
		trendingMovies,
		trendingTv,
		nowPlaying,
		actionMovies,
		boxOffice,
		newThisWeekMovies,
		newThisWeekTv,
	] = await Promise.all([
		getTrendingMovies("week"),
		getTrendingTv("week"),
		getNowPlayingMovies(),
		discoverMovies({ withGenres: "28", sortBy: "popularity.desc" }),
		getTraktBoxOffice().catch(() => []),
		discoverMovies({
			releaseDateGte: fromDateStr,
			releaseDateLte: toDateStr,
			sortBy: "popularity.desc",
		}),
		discoverTv({ airDateGte: fromDateStr, airDateLte: toDateStr, sortBy: "popularity.desc" }),
	]);

	// Enrich all hero candidates so the client can pick the first unwatched one
	const heroPool = trendingMovies.results.slice(0, 8);
	const heroData = await Promise.all(
		heroPool.map(async (movie) => {
			const [mdb, details, images] = await Promise.all([
				getMediaByTmdbId("movie", movie.id).catch(() => null),
				getMovieDetails(movie.id).catch(() => null),
				getTitleImages("movie", movie.id).catch(() => null),
			]);
			const logo = images?.logos
				?.filter((l) => l.iso_639_1 === "en" || l.iso_639_1 === null)
				.sort((a, b) => b.vote_average - a.vote_average)[0];
			const runtime = details?.runtime ?? null;
			const h = runtime ? Math.floor(runtime / 60) : 0;
			const m = runtime ? runtime % 60 : 0;
			return {
				titleId: slugify("movie", movie.id),
				title: movie.title,
				overview: movie.overview,
				backdropUrl: tmdbBackdropUrl(movie.backdrop_path ?? null, "original"),
				releaseYear: movie.release_date?.slice(0, 4) ?? null,
				runtime: runtime ? (h > 0 ? `${h}h ${m}m` : `${m}m`) : null,
				genreNames: (movie.genre_ids ?? [])
					.slice(0, 3)
					.map((id) => GENRES[id])
					.filter(Boolean),
				ratings: mdb?.ratings ?? [],
				logoUrl: logo ? `https://image.tmdb.org/t/p/w500${logo.file_path}` : null,
			};
		}),
	);

	const topRatedThisWeek = [...trendingMovies.results]
		.sort((a, b) => b.vote_average - a.vote_average)
		.slice(0, 14)
		.map(movieToCard);

	// Fetch more than displayed — client-side watched filtering will reduce the count
	const trendingCards = trendingMovies.results.slice(0, 20).map(movieToCard);
	const newReleaseCards = nowPlaying.results.slice(0, 20).map(movieToCard);
	const tvCards = trendingTv.results.slice(0, 20).map(tvToCard);
	const actionCards = actionMovies.results.slice(0, 20).map(movieToCard);

	// Merge movies + TV released this week, sorted by popularity
	const newThisWeekCards = [
		...newThisWeekMovies.results.map(movieToCard),
		...newThisWeekTv.results.map(tvToCard),
	]
		.sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
		.slice(0, 20);

	// Box office — enrich with TMDB poster data
	const boxOfficeCards: import("@/types/media").MediaCard[] = await Promise.all(
		boxOffice.slice(0, 10).map(async (item) => {
			const tmdbId = item.movie.ids.tmdb;
			// Check if we already have this movie in trending/now playing
			const existing = [...trendingMovies.results, ...nowPlaying.results].find(
				(m) => m.id === tmdbId,
			);
			if (existing) {
				return movieToCard(existing);
			}
			// Fetch TMDB details for poster
			try {
				const details = await getMovieDetails(tmdbId);
				return {
					id: slugify("movie", tmdbId),
					title: details.title,
					posterPath: details.poster_path,
					year: details.release_date ? Number(details.release_date.slice(0, 4)) : item.movie.year,
					mediaType: "movie" as const,
					score: details.vote_average ? Math.round(details.vote_average * 10) : null,
					genres: details.genres.map((g) => g.name),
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
		? `https://image.tmdb.org/t/p/original${trendingCards[0].posterPath}`
		: null;

	const allItems = [
		...topRatedThisWeek,
		...trendingCards,
		...newReleaseCards,
		...newThisWeekCards,
		...tvCards,
		...actionCards,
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

				{/* ── SPOTLIGHT GRID ── */}
				<AnimateIn className="mx-auto max-w-[1400px] px-4 pt-10 md:px-12 md:pt-12">
					<SectionHeader
						title="Top Rated This Week"
						icon="★"
						iconColor="red"
						seeAllHref="/search?type=movie"
					/>
					<WatchedCardRow items={topRatedThisWeek} variant="spotlight" minItems={7} />
				</AnimateIn>

				{/* ── EXPANDING CARDS — "Trending Now" ── */}
				<AnimateIn>
					<section className="relative mt-10 overflow-hidden py-12 md:mt-12 md:py-16">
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
							<SectionHeader
								title="Trending Now"
								icon="↗"
								iconColor="purple"
								seeAllHref="/search?type=movie"
							/>
							<WatchedCardRow items={trendingCards} variant="expanding" minItems={3} />
						</div>
					</section>
				</AnimateIn>

				{/* ── FEATURED PICK ── */}
				{featuredCard && (
					<AnimateIn>
						<FeaturedPick media={featuredCard} backdropPath={featuredBackdrop} />
					</AnimateIn>
				)}

				{/* ── PERSONALIZED ── */}
				<AnimateIn className="mx-auto mt-10 max-w-[1400px] px-4 md:mt-12 md:px-12">
					<HomePersonalized />
				</AnimateIn>

				{/* ── BOX OFFICE ── */}
				{boxOfficeCards.length > 0 && (
					<AnimateIn>
						<AmbientSection
							posterPath={boxOfficeCards[0]?.posterPath}
							className="mt-10 py-10 md:mt-12 md:py-12"
						>
							<div className="mx-auto max-w-[1400px] px-4 md:px-12">
								<WatchedCardRow
									title="Box Office This Week"
									items={boxOfficeCards}
									icon="💰"
									iconColor="gold"
								/>
							</div>
						</AmbientSection>
					</AnimateIn>
				)}

				{/* ── 3D TILT ROW — "New Releases" (watched filtered) ── */}
				<AnimateIn>
					<AmbientSection
						posterPath={newReleaseCards[0]?.posterPath}
						className="mt-10 py-10 md:mt-12 md:py-12"
					>
						<div className="mx-auto max-w-[1400px] px-4 md:px-12">
							<WatchedCardRow
								items={newReleaseCards}
								minItems={3}
								variant="tilt"
								title="New Releases"
								icon="✨"
								iconColor="teal"
								seeAllHref="/search?type=movie"
							/>
						</div>
					</AmbientSection>
				</AnimateIn>

				{/* ── "New This Week" — released in the last 7 days ── */}
				{newThisWeekCards.length >= 3 && (
					<AnimateIn className="mx-auto mt-10 max-w-[1400px] px-4 md:mt-12 md:px-12">
						<WatchedCardRow
							items={newThisWeekCards}
							minItems={3}
							title="New This Week"
							icon="🆕"
							iconColor="purple"
							seeAllHref="/search"
						/>
					</AnimateIn>
				)}

				{/* ── "Popular TV Shows" on section-band (watched filtered) ── */}
				<AnimateIn>
					<div className="section-band mt-10 md:mt-12">
						<div className="mx-auto max-w-[1400px] px-4 md:px-12">
							<WatchedCardRow
								items={tvCards}
								minItems={3}
								title="Popular TV Shows"
								icon="▶"
								iconColor="gold"
								seeAllHref="/search?type=tv"
							/>
						</div>
					</div>
				</AnimateIn>

				{/* ── "Action & Thriller" (watched filtered) ── */}
				<AnimateIn className="mx-auto mt-10 max-w-[1400px] px-4 pb-8 md:mt-12 md:px-12">
					<WatchedCardRow
						items={actionCards}
						minItems={3}
						title="Action & Thriller"
						icon="⚡"
						iconColor="red"
						seeAllHref="/search?type=movie&genre=28"
					/>
				</AnimateIn>
			</div>
		</HomeRdWrapper>
	);
}
