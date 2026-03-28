import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { AiSummary } from "@/components/media/ai-summary";
import { BackdropHero } from "@/components/media/backdrop-hero";
import { CastList } from "@/components/media/cast-list";
import { DiaryForm } from "@/components/media/diary-form";
import { FilteredPosterRow } from "@/components/media/filtered-poster-row";
import { PosterFallback } from "@/components/media/poster-fallback";
import { RatingBadge } from "@/components/media/rating-badge";
import { StreamingBadges } from "@/components/media/streaming-badge";
import { TrailerEmbed } from "@/components/media/trailer-embed";
import { TvProgressTracker } from "@/components/media/tv-progress";
import { WatchProviders } from "@/components/media/watch-providers";
import { ScoreRing } from "@/components/ui/score-ring";
import { tmdbPosterUrl } from "@/lib/constants";
import { movieToCard, tvToCard } from "@/lib/converters";
import { enrichTitle } from "@/lib/enrich";
import {
	getMovieWatchProviders,
	getSimilarMovies,
	getSimilarTv,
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

	return {
		title: title.title,
		description: title.overview.slice(0, 160),
	};
}

export default async function TitlePage({ params }: TitlePageProps) {
	const { id } = await params;
	const parsed = parseSlug(id);

	if (!parsed) {
		notFound();
	}

	const [title, watchProvidersData, similarData, tvDetailsData] = await Promise.all([
		enrichTitle(parsed.type, parsed.tmdbId),
		(parsed.type === "movie"
			? getMovieWatchProviders(parsed.tmdbId)
			: getTvWatchProviders(parsed.tmdbId)
		).catch(() => null),
		(parsed.type === "movie" ? getSimilarMovies(parsed.tmdbId) : getSimilarTv(parsed.tmdbId)).catch(
			() => null,
		),
		parsed.type === "tv" ? getTvDetails(parsed.tmdbId).catch(() => null) : Promise.resolve(null),
	]);

	if (!title) {
		notFound();
	}

	// Fetch TV season data for episode tracker (seasons fetched in parallel after details)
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
				seasonNumbers.slice(-3).map((n) => getTvSeasonDetails(parsed.tmdbId, n).catch(() => null)),
			);
			tvSeasons = seasonData
				.filter((s): s is NonNullable<typeof s> => s !== null)
				.map((s) => ({
					seasonNumber: s.season_number,
					name: s.name,
					episodes: s.episodes,
				}));
		} catch {
			// skip season fetch errors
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

	return (
		<div>
			<BackdropHero title={title} />

			<div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
				{/* Mobile poster — visible below md, overlaps hero */}
				<div className="mx-4 -mt-16 mb-6 md:hidden">
					<div className="w-[100px] overflow-hidden rounded-xl shadow-lg">
						{posterUrl ? (
							<Image
								src={posterUrl}
								alt={title.title}
								width={100}
								height={150}
								className="w-full"
								priority
							/>
						) : (
							<PosterFallback title={title.title} className="w-full" />
						)}
					</div>
				</div>

				{/* Two-column layout: Poster + Info */}
				<div className="flex flex-col gap-8 md:flex-row">
					{/* Desktop poster — overlaps hero */}
					<div className="hidden flex-shrink-0 md:block">
						<div className="relative -mt-32 w-[220px] overflow-hidden rounded-xl shadow-lg lg:w-[260px]">
							{posterUrl ? (
								<Image
									src={posterUrl}
									alt={title.title}
									width={260}
									height={390}
									className="w-full"
									priority
								/>
							) : (
								<PosterFallback title={title.title} className="w-full" />
							)}
						</div>
					</div>

					{/* Info column */}
					<div className="flex-1 space-y-8">
						{/* Score headline + ratings */}
						<div className="flex flex-wrap items-start gap-5">
							{title.score !== null && (
								<div className="flex flex-col items-center gap-1">
									<ScoreRing score={title.score} size="lg" />
									<span className="text-[10px] font-medium uppercase tracking-wider text-text-muted">
										Score
									</span>
								</div>
							)}
							<RatingBadge ratings={title.ratings} score={null} className="flex-1" />
						</div>

						{/* Overview */}
						{title.overview && (
							<section>
								<h2 className="mb-3 font-heading text-xl font-bold text-text-primary">Overview</h2>
								<p className="max-w-3xl leading-relaxed text-text-secondary">{title.overview}</p>
							</section>
						)}

						{/* Trailer */}
						{title.trailer && <TrailerEmbed trailerUrl={title.trailer} />}

						{/* AI Summary — lazy loaded on demand */}
						<AiSummary
							title={title.title}
							year={title.year}
							overview={title.overview}
							genres={title.genres}
						/>

						{/* Diary entry */}
						<DiaryForm
							titleId={title.id}
							title={title.title}
							posterPath={title.posterPath}
							mediaType={title.mediaType}
							year={title.year}
						/>

						{/* Where to Watch (TMDB providers) */}
						<WatchProviders providers={usProviders} />

						{/* Fallback: MDBList streaming badges if no TMDB providers */}
						{!usProviders && title.streams.length > 0 && (
							<section>
								<h2 className="mb-3 font-heading text-xl font-bold text-text-primary">
									Available On
								</h2>
								<StreamingBadges streams={title.streams} />
							</section>
						)}
					</div>
				</div>

				{/* TV Episode Tracker */}
				{parsed.type === "tv" && tvSeasons.length > 0 && (
					<div className="mt-8">
						<TvProgressTracker showId={title.id} seasons={tvSeasons} />
					</div>
				)}

				{/* Cast — full width */}
				<CastList cast={title.cast} className="mt-8" />

				{/* Similar Titles */}
				{similarCards.length > 0 && (
					<FilteredPosterRow title="You Might Also Like" items={similarCards} className="mt-8" />
				)}

				{/* Details */}
				<section className="mt-8">
					<h2 className="mb-3 font-heading text-xl font-bold text-text-primary">Details</h2>
					<dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3 md:grid-cols-4">
						{title.status && (
							<div>
								<dt className="text-text-muted">Status</dt>
								<dd className="font-medium text-text-primary">{title.status}</dd>
							</div>
						)}
						{title.language && (
							<div>
								<dt className="text-text-muted">Language</dt>
								<dd className="font-medium text-text-primary">{title.language.toUpperCase()}</dd>
							</div>
						)}
						{title.ids.imdb && (
							<div>
								<dt className="text-text-muted">IMDb</dt>
								<dd className="font-medium text-text-primary">{title.ids.imdb}</dd>
							</div>
						)}
					</dl>
				</section>
			</div>
		</div>
	);
}
