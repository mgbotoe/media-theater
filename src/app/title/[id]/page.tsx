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
import { TitleInfo } from "@/components/title/title-info";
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

	// TV season data
	let tvSeasons: {
		seasonNumber: number;
		name: string;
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
			<TitleHero title={title.title} backdropPath={title.backdropPath} tagline={title.tagline} />

			{/* Main content — poster + info grid */}
			<div className="relative z-10 mx-auto -mt-20 grid max-w-[1400px] gap-8 overflow-hidden px-4 md:grid-cols-[240px_1fr] md:gap-10 md:px-12">
				{/* Poster */}
				<div className="mx-auto md:mx-0">
					<div className="group/poster w-[160px] md:w-[240px]">
						{posterUrl ? (
							<Image
								src={posterUrl}
								alt={title.title}
								width={240}
								height={360}
								className="w-full rounded-[14px] shadow-[0_16px_56px_rgba(0,0,0,0.6),0_0_0_1px_rgba(255,255,255,0.04)] transition-transform duration-[400ms] ease-out group-hover/poster:-translate-y-1 group-hover/poster:scale-[1.01]"
								priority
							/>
						) : (
							<div className="aspect-[2/3] rounded-[14px]">
								<PosterFallback title={title.title} />
							</div>
						)}
					</div>
				</div>

				<TitleInfo
					title={title}
					logoUrl={logoUrl}
					metaParts={metaParts}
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

			{/* Cast */}
			<AnimateIn className="mx-auto mt-10 max-w-[1400px] px-4 md:px-12">
				<CastList cast={title.cast} />
			</AnimateIn>

			{/* Collection */}
			{collectionCards.length > 1 && title.collection && (
				<AnimateIn className="mx-auto mt-10 max-w-[1400px] px-4 md:px-12">
					<HomeCardRow
						title={title.collection.name}
						items={collectionCards}
						icon="🎬"
						iconColor="purple"
					/>
				</AnimateIn>
			)}

			{/* Similar titles */}
			{similarCards.length > 0 && (
				<AnimateIn className="mx-auto mt-10 max-w-[1400px] px-4 pb-12 md:px-12">
					<WatchedCardRow items={similarCards} minItems={3} title="You Might Also Like" />
				</AnimateIn>
			)}
		</div>
	);
}
