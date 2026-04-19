import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";

import { ArcTracker } from "@/components/media/arc-tracker";
import { CastList } from "@/components/media/cast-list";
import { HomeCardRow } from "@/components/media/home-card-row";
import { PosterFallback } from "@/components/media/poster-fallback";
import { TraktProgressBar } from "@/components/media/trakt-progress-bar";
import { TvProgressTracker } from "@/components/media/tv-progress";
import { WatchedCardRow } from "@/components/media/watched-filter";
import { TitleHero } from "@/components/title/title-hero";
import { TitleHistory } from "@/components/title/title-history";
import { TitleInfo } from "@/components/title/title-info";
import { TitleRail } from "@/components/title/title-rail";
import { TitleSeasons } from "@/components/title/title-seasons";
import { AnimateIn } from "@/components/ui/animate-in";
import { isArcEligible } from "@/lib/arc-utils";
import { CACHE_TMDB_LONG } from "@/lib/config";
import { tmdbPosterUrl } from "@/lib/constants";
import { movieToCard, tvToCard } from "@/lib/converters";
import { enrichTitle } from "@/lib/enrich";
import {
	fetchTmdb,
	getMovieWatchProviders,
	getSimilarMovies,
	getSimilarTv,
	getTitleImages,
	getTvDetails,
	getTvSeasonDetails,
	getTvWatchProviders,
} from "@/lib/tmdb";
import { parseSlug } from "@/lib/utils";

interface TitlePageProps {
	params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: TitlePageProps): Promise<Metadata> {
	const { id } = await params;
	const parsed = parseSlug(id);
	if (!parsed) return { title: "Not Found" };

	const title = await enrichTitle(parsed.type, parsed.tmdbId);
	if (!title) return { title: "Not Found" };

	const description = (title.overview ?? "").slice(0, 160);
	const ogImage = title.backdropPath
		? `https://image.tmdb.org/t/p/w1280${title.backdropPath}`
		: title.posterPath
			? `https://image.tmdb.org/t/p/w780${title.posterPath}`
			: undefined;

	return {
		title: title.title,
		description,
		openGraph: {
			title: title.title,
			description,
			...(ogImage ? { images: [{ url: ogImage, width: 1280, height: 720 }] } : {}),
		},
		twitter: {
			card: "summary_large_image",
			title: title.title,
			description,
			...(ogImage ? { images: [ogImage] } : {}),
		},
	};
}

export default async function TitlePage({ params }: TitlePageProps) {
	const { id } = await params;
	const parsed = parseSlug(id);
	if (!parsed) notFound();

	const [title, watchProvidersData, similarData, tvDetailsData, imagesData] = await Promise.all([
		enrichTitle(parsed.type, parsed.tmdbId),
		(parsed.type === "movie"
			? getMovieWatchProviders(parsed.tmdbId)
			: getTvWatchProviders(parsed.tmdbId)
		).catch(() => null),
		(parsed.type === "movie" ? getSimilarMovies(parsed.tmdbId) : getSimilarTv(parsed.tmdbId)).catch(
			() => null,
		),
		parsed.type === "tv" ? getTvDetails(parsed.tmdbId).catch(() => null) : Promise.resolve(null),
		getTitleImages(parsed.type, parsed.tmdbId).catch(() => null),
	]);

	if (!title) notFound();

	// Title logo — best English logo by vote average
	const titleLogo = imagesData?.logos
		?.filter((l) => l.iso_639_1 === "en" || l.iso_639_1 === null)
		.sort((a, b) => b.vote_average - a.vote_average)[0];
	const logoUrl = titleLogo ? `https://image.tmdb.org/t/p/w500${titleLogo.file_path}` : null;

	// TV season data — include poster + air year for the editorial seasons grid
	let tvSeasons: {
		seasonNumber: number;
		name: string;
		posterPath: string | null;
		airYear: string | null;
		episodes: import("@/types/tmdb").TmdbEpisode[];
	}[] = [];

	if (tvDetailsData) {
		try {
			const seasonNumbers = Array.from(
				{ length: tvDetailsData.number_of_seasons },
				(_, i) => i + 1,
			);
			const seasonData = await Promise.all(
				seasonNumbers.map((n) => getTvSeasonDetails(parsed.tmdbId, n).catch(() => null)),
			);
			tvSeasons = seasonData
				.filter((s): s is NonNullable<typeof s> => s !== null)
				.map((s) => ({
					seasonNumber: s.season_number,
					name: s.name,
					posterPath: s.poster_path ?? null,
					airYear: s.air_date ? s.air_date.slice(0, 4) : null,
					episodes: s.episodes,
				}));
		} catch {
			// skip
		}
	}

	const posterUrl = tmdbPosterUrl(title.posterPath, "lg");
	const usProviders = watchProvidersData?.results?.US ?? null;
	const similarCards = similarData
		? similarData.results
				.slice(0, 20)
				.map((item) =>
					parsed.type === "movie"
						? movieToCard(item as import("@/types/tmdb").TmdbMovieListItem)
						: tvToCard(item as import("@/types/tmdb").TmdbTvListItem),
				)
		: [];

	// Franchise / Collection
	let collectionCards: import("@/types/media").MediaCard[] = [];
	if (title.collection) {
		try {
			const col = await fetchTmdb<{
				id: number;
				name: string;
				parts: import("@/types/tmdb").TmdbMovieListItem[];
			}>(`/collection/${title.collection.id}`, undefined, CACHE_TMDB_LONG);
			collectionCards = col.parts
				.sort((a, b) => (a.release_date ?? "").localeCompare(b.release_date ?? ""))
				.map((m) => movieToCard(m));
		} catch {
			// skip
		}
	}

	// Meta line
	const metaParts: string[] = [];
	if (title.year) metaParts.push(String(title.year));
	if (title.runtime) {
		const h = Math.floor(title.runtime / 60);
		const m = title.runtime % 60;
		metaParts.push(h > 0 ? `${h}h ${m}m` : `${m}m`);
	}
	if (tvDetailsData) {
		metaParts.push(
			`${tvDetailsData.number_of_seasons} Season${tvDetailsData.number_of_seasons !== 1 ? "s" : ""}`,
		);
		metaParts.push(
			`${tvDetailsData.number_of_episodes} Episode${tvDetailsData.number_of_episodes !== 1 ? "s" : ""}`,
		);
	}

	return (
		<div className="-mt-14">
			<TitleHero title={title.title} backdropPath={title.backdropPath} />

			{/* Main content — poster + info + right-rail utility. Reads as magazine
			    layout: masthead (poster) + body (info) + utility rail. Rail stacks
			    under info on mobile/tablet via grid auto-reflow. */}
			<div className="relative z-10 mx-auto -mt-16 grid max-w-[1280px] gap-8 px-4 md:grid-cols-[220px_1fr] md:gap-10 md:px-8 lg:grid-cols-[220px_minmax(0,1fr)_300px] lg:gap-12">
				{/* Poster — canonical: sharp corners, rule border, no shadow */}
				<div className="mx-auto md:mx-0">
					<div className="group/poster w-[160px] md:w-[220px]">
						{posterUrl ? (
							<Image
								src={posterUrl}
								alt={title.title}
								width={220}
								height={330}
								className="w-full border border-rule transition-transform duration-[400ms] ease-out group-hover/poster:-translate-y-1"
								priority
							/>
						) : (
							<div className="aspect-[2/3] border border-rule">
								<PosterFallback title={title.title} />
							</div>
						)}
					</div>
				</div>

				<TitleInfo title={title} logoUrl={logoUrl} metaParts={metaParts} />

				<TitleRail
					title={title}
					usProviders={usProviders}
					tvDetails={
						tvDetailsData
							? {
									number_of_seasons: tvDetailsData.number_of_seasons,
									number_of_episodes: tvDetailsData.number_of_episodes,
								}
							: null
					}
				/>
			</div>

			{/* Trakt progress */}
			{parsed.type === "tv" && (
				<AnimateIn className="mx-auto mt-10 max-w-[1400px] px-4 md:px-12">
					<TraktProgressBar showId={title.id} />
				</AnimateIn>
			)}

			{/* Arc Tracker for eligible anime */}
			{parsed.type === "tv" &&
				tvDetailsData &&
				isArcEligible(
					tvDetailsData.genres,
					tvDetailsData.origin_country,
					tvDetailsData.number_of_episodes,
				) && (
					<AnimateIn className="mx-auto mt-10 max-w-[1400px] px-4 md:px-12">
						<ArcTracker
							tmdbId={parsed.tmdbId}
							title={title.title}
							totalEpisodes={tvDetailsData.number_of_episodes}
							seasonBreakdown={tvSeasons
								.map((s) => `S${s.seasonNumber}: ${s.episodes.length} eps`)
								.join(", ")}
							tvSeasons={tvSeasons}
							showId={title.id}
						/>
					</AnimateIn>
				)}

			{/* TV episode tracker */}
			{parsed.type === "tv" && tvSeasons.length > 0 && (
				<AnimateIn className="mx-auto mt-10 max-w-[1400px] px-4 md:px-12">
					<TvProgressTracker showId={title.id} seasons={tvSeasons} />
				</AnimateIn>
			)}

			{/* Your History — client-side editorial beat (only renders when you've watched it) */}
			<TitleHistory titleId={title.id} />

			{/* Section numbering: Seasons (if TV) → Cast → Collection → Similar.
			    All shift down by 1 when Seasons is present. */}

			{/* Seasons grid (TV only) — /01/ */}
			{tvSeasons.length > 0 && (
				<TitleSeasons
					showId={title.id}
					seasons={tvSeasons.map((s) => ({
						seasonNumber: s.seasonNumber,
						name: s.name,
						posterPath: s.posterPath,
						airYear: s.airYear,
						episodeCount: s.episodes.length,
					}))}
				/>
			)}

			{/* Cast — /01/ (movies) or /02/ (TV) */}
			{title.cast.length > 0 &&
				(() => {
					const castNum = tvSeasons.length > 0 ? "02" : "01";
					return (
						<AnimateIn className="mx-auto mt-14 max-w-[1400px] px-4 md:px-12">
							<div className="mb-6 grid grid-cols-[auto_1fr_auto] items-baseline gap-6 border-b border-rule pb-5">
								<span className="font-serif text-5xl font-medium text-ink-faint tabular-nums md:text-6xl">
									{castNum}
								</span>
								<div>
									<div className="mb-2 flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
										<span className="text-brand-ink">/{castNum}/</span>
										<span>The Company</span>
									</div>
									<h2
										className="font-serif text-3xl font-medium text-ink md:text-4xl"
										style={{ letterSpacing: "-0.01em" }}
									>
										The{" "}
										<em className="text-brand-ink" style={{ fontStyle: "italic" }}>
											cast.
										</em>
									</h2>
								</div>
								<span className="font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
									{title.cast.length} credits
								</span>
							</div>
							<CastList cast={title.cast} />
						</AnimateIn>
					);
				})()}

			{/* Collection — shifts down with Seasons */}
			{collectionCards.length > 1 &&
				title.collection &&
				(() => {
					const colNum = tvSeasons.length > 0 ? "03" : "02";
					return (
						<AnimateIn className="mx-auto mt-14 max-w-[1400px] px-4 md:px-12">
							<div className="mb-6 grid grid-cols-[auto_1fr_auto] items-baseline gap-6 border-b border-rule pb-5">
								<span className="font-serif text-5xl font-medium text-ink-faint tabular-nums md:text-6xl">
									{colNum}
								</span>
								<div>
									<div className="mb-2 flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
										<span className="text-brand-ink">/{colNum}/</span>
										<span>The Collection</span>
									</div>
									<h2
										className="font-serif text-3xl font-medium text-ink md:text-4xl"
										style={{ letterSpacing: "-0.01em" }}
									>
										Part of{" "}
										<em className="text-brand-ink" style={{ fontStyle: "italic" }}>
											{title.collection.name}
										</em>
									</h2>
								</div>
								<span className="font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
									{collectionCards.length} films
								</span>
							</div>
							<HomeCardRow title="" items={collectionCards} />
						</AnimateIn>
					);
				})()}

			{/* Similar titles — last numbered section, shifts with Seasons + Collection */}
			{similarCards.length > 0 &&
				(() => {
					const simNum = String(
						1 +
							(tvSeasons.length > 0 ? 1 : 0) +
							(collectionCards.length > 1 && title.collection ? 1 : 0) +
							1,
					).padStart(2, "0");
					return (
						<AnimateIn className="mx-auto mt-14 max-w-[1400px] px-4 pb-14 md:px-12">
							<div className="mb-6 grid grid-cols-[auto_1fr_auto] items-baseline gap-6 border-b border-rule pb-5">
								<span className="font-serif text-5xl font-medium text-ink-faint tabular-nums md:text-6xl">
									{simNum}
								</span>
								<div>
									<div className="mb-2 flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
										<span className="text-brand-ink">/{simNum}/</span>
										<span>Further Viewing</span>
									</div>
									<h2
										className="font-serif text-3xl font-medium text-ink md:text-4xl"
										style={{ letterSpacing: "-0.01em" }}
									>
										You might{" "}
										<em className="text-brand-ink" style={{ fontStyle: "italic" }}>
											also like.
										</em>
									</h2>
								</div>
							</div>
							<WatchedCardRow items={similarCards} minItems={3} title="" />
						</AnimateIn>
					);
				})()}
		</div>
	);
}
