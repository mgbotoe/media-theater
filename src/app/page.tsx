import { Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ExpandingRow } from "@/components/media/expanding-row";
import { FeaturedPick } from "@/components/media/featured-pick";
import { HomeCardRow } from "@/components/media/home-card-row";
import { HomePersonalized } from "@/components/media/home-personalized";
import { HomeRdWrapper } from "@/components/media/home-rd-wrapper";
import { MoodPicks } from "@/components/media/mood-picks";
import { RatingPills } from "@/components/media/rating-badge";
import { HeroRdBadge } from "@/components/media/rd-badge";
import { SectionHeader } from "@/components/media/section-header";
import { SpotlightGrid } from "@/components/media/spotlight-grid";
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
import { discoverMovies } from "@/lib/tmdb-discover";
import { getTraktBoxOffice } from "@/lib/trakt";
import { slugify } from "@/lib/utils";

export const revalidate = 300;

export default async function HomePage() {
	const [trendingMovies, trendingTv, nowPlaying, actionMovies, boxOffice] = await Promise.all([
		getTrendingMovies("week"),
		getTrendingTv("week"),
		getNowPlayingMovies(),
		discoverMovies({ withGenres: "28", sortBy: "popularity.desc" }),
		getTraktBoxOffice().catch(() => []),
	]);

	const heroPool = trendingMovies.results.slice(0, 5);
	const heroIndex = heroPool.length > 0 ? Math.floor((Date.now() / 300000) % heroPool.length) : 0;
	const hero = heroPool[heroIndex];
	const heroBackdrop = tmdbBackdropUrl(hero?.backdrop_path ?? null, "original");
	const heroSlug = hero ? slugify("movie", hero.id) : "";

	// Fetch hero extras (MDBList ratings + TMDB runtime + logo) in parallel
	const [heroMdb, heroDetails, heroImages] = hero
		? await Promise.all([
				getMediaByTmdbId("movie", hero.id),
				getMovieDetails(hero.id),
				getTitleImages("movie", hero.id).catch(() => null),
			])
		: [null, null, null];

	const heroRuntime = heroDetails?.runtime ?? null;
	const heroRatings = heroMdb?.ratings ?? [];
	const heroLogo = heroImages?.logos
		?.filter((l) => l.iso_639_1 === "en" || l.iso_639_1 === null)
		.sort((a, b) => b.vote_average - a.vote_average)[0];
	const heroLogoUrl = heroLogo ? `https://image.tmdb.org/t/p/w500${heroLogo.file_path}` : null;

	function formatRuntime(minutes: number): string {
		const h = Math.floor(minutes / 60);
		const m = minutes % 60;
		return h > 0 ? `${h}h ${m}m` : `${m}m`;
	}

	const topRatedThisWeek = [...trendingMovies.results]
		.sort((a, b) => b.vote_average - a.vote_average)
		.slice(0, 7)
		.map(movieToCard);

	const trendingCards = trendingMovies.results
		.filter((m) => m.id !== hero?.id)
		.slice(0, 10)
		.map(movieToCard);
	const newReleaseCards = nowPlaying.results.slice(0, 10).map(movieToCard);
	const tvCards = trendingTv.results.slice(0, 10).map(tvToCard);
	const actionCards = actionMovies.results.slice(0, 10).map(movieToCard);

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
			// Fetch minimal TMDB data for poster
			try {
				const { fetchTmdb } = await import("@/lib/tmdb");
				const data = await fetchTmdb<{
					id: number;
					title: string;
					poster_path: string | null;
					vote_average: number;
					genre_ids: number[];
					release_date: string;
					overview: string;
				}>(`/movie/${tmdbId}`, undefined, 86400);
				return movieToCard(data as import("@/types/tmdb").TmdbMovieListItem);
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

	const featuredSource = trendingMovies.results.find(
		(m) => m.id !== hero?.id && m.backdrop_path && m.vote_average >= 7,
	);
	const featuredCard = featuredSource ? movieToCard(featuredSource) : null;
	const featuredBackdrop = featuredSource?.backdrop_path ?? null;

	const trendingAmbient = trendingCards[0]?.posterPath
		? `https://image.tmdb.org/t/p/original${trendingCards[0].posterPath}`
		: null;

	const allItems = [
		...topRatedThisWeek,
		...trendingCards,
		...newReleaseCards,
		...tvCards,
		...actionCards,
		...(featuredCard ? [featuredCard] : []),
	];

	return (
		<HomeRdWrapper items={allItems}>
			<div className="-mt-14 pb-8">
				{/* ── HERO ── */}
				{hero && (
					<section className="group/hero relative h-[85vh] min-h-[520px] w-full overflow-hidden md:h-[92vh] md:min-h-[600px]">
						{heroBackdrop && (
							<div className="absolute inset-0">
								<Image
									src={heroBackdrop}
									alt={hero.title}
									fill
									sizes="100vw"
									className="object-cover transition-transform duration-[14s] ease-out will-change-transform group-hover/hero:scale-[1.04]"
									priority
								/>
							</div>
						)}

						<div
							className="absolute inset-0"
							style={{
								background: [
									"linear-gradient(to top, var(--background) 0%, rgba(10,10,22,0.7) 35%, rgba(10,10,22,0.2) 60%, transparent 100%)",
									"linear-gradient(to right, rgba(10,10,22,0.75) 0%, rgba(10,10,22,0.2) 45%, transparent 70%)",
								].join(", "),
							}}
						/>

						<div
							className="pointer-events-none absolute bottom-0 left-0 h-[400px] w-[400px] blur-[80px] md:h-[500px] md:w-[600px]"
							style={{
								background:
									"radial-gradient(ellipse at bottom left, var(--accent-purple-glow), transparent 70%)",
							}}
						/>

						{/* Glass info panel — responsive positioning + sizing */}
						<div className="absolute bottom-12 left-4 right-4 z-10 max-w-[540px] rounded-[20px] border border-white/[0.06] bg-[rgba(18,18,38,0.55)] px-5 py-6 shadow-[0_20px_60px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.03)] backdrop-blur-[36px] backdrop-saturate-[1.3] transition-all duration-[400ms] ease-out hover:-translate-y-1 hover:shadow-[0_28px_72px_rgba(0,0,0,0.5),0_0_40px_var(--accent-purple-glow),inset_0_1px_0_rgba(255,255,255,0.04)] md:bottom-[72px] md:left-12 md:right-auto md:px-8 md:py-7">
							<div className="mb-3 flex flex-wrap items-center gap-2">
								<span className="rounded-md bg-accent-red px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.5px] text-white">
									★ Trending #1
								</span>
								{hero.release_date && (
									<span className="rounded-md border border-white/[0.06] bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-text-secondary">
										{hero.release_date.slice(0, 4)}
									</span>
								)}
								{heroRuntime && (
									<span className="rounded-md border border-white/[0.06] bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-text-secondary">
										{formatRuntime(heroRuntime)}
									</span>
								)}
								<HeroRdBadge titleId={heroSlug} />
							</div>

							{heroLogoUrl ? (
								<Image
									src={heroLogoUrl}
									alt={hero.title}
									width={400}
									height={120}
									className="max-h-[60px] w-auto max-w-[320px] object-contain drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)] md:max-h-[80px] md:max-w-[380px]"
								/>
							) : (
								<h1 className="font-heading text-2xl font-bold leading-[1.1] md:text-[40px]">
									{hero.title}
								</h1>
							)}

							<p className="mt-1.5 text-[13px] text-text-muted">
								{[
									hero.genre_ids
										?.slice(0, 3)
										.map((id) => GENRES[id])
										.filter(Boolean)
										.join(", "),
								]
									.filter(Boolean)
									.join(" · ")}
							</p>

							{/* Multi-source ratings */}
							<RatingPills ratings={heroRatings} className="mt-2.5" />

							<p className="mt-3 line-clamp-2 text-sm leading-[1.65] text-text-secondary md:line-clamp-3">
								{hero.overview}
							</p>

							<div className="mt-4 flex gap-2.5 md:mt-5">
								<Link
									href={`/title/${heroSlug}`}
									className="inline-flex items-center gap-2 rounded-[10px] bg-accent-red px-5 py-2.5 text-[13px] font-semibold text-white shadow-[0_4px_16px_var(--accent-red-glow)] transition-all duration-250 hover:-translate-y-0.5 hover:bg-[#ff6b75] hover:shadow-[0_8px_28px_var(--accent-red-glow)] active:scale-[0.97] md:px-[26px] md:py-[11px]"
								>
									<Play className="h-3.5 w-3.5 fill-current" />
									View Details
								</Link>
								<Link
									href={`/title/${heroSlug}`}
									className="rounded-[10px] border border-white/[0.08] bg-white/[0.06] px-5 py-2.5 text-[13px] font-semibold text-text-primary transition-all duration-250 hover:bg-white/10 md:px-[26px] md:py-[11px]"
								>
									+ Watchlist
								</Link>
							</div>
						</div>
					</section>
				)}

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
					<SpotlightGrid items={topRatedThisWeek} />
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
							<ExpandingRow items={trendingCards} />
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
					<AnimateIn className="mx-auto mt-10 max-w-[1400px] px-4 md:mt-12 md:px-12">
						<HomeCardRow
							title="Box Office This Week"
							items={boxOfficeCards}
							icon="💰"
							iconColor="gold"
						/>
					</AnimateIn>
				)}

				{/* ── 3D TILT ROW — "New Releases" (watched filtered) ── */}
				<AnimateIn className="mx-auto mt-10 max-w-[1400px] px-4 md:mt-12 md:px-12">
					<WatchedCardRow
						items={newReleaseCards}
						minItems={3}
						variant="tilt"
						title="New Releases"
						icon="✨"
						iconColor="teal"
						seeAllHref="/search?type=movie"
					/>
				</AnimateIn>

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
