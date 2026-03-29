import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { AiSummary } from "@/components/media/ai-summary";
import { CastList } from "@/components/media/cast-list";
import { DiaryForm } from "@/components/media/diary-form";
import { HomeCardRow } from "@/components/media/home-card-row";
import { PosterFallback } from "@/components/media/poster-fallback";
import { RatingPills } from "@/components/media/rating-badge";
import { RdWatchOption } from "@/components/media/rd-watch-option";
import { StreamingBadges } from "@/components/media/streaming-badge";
import { TrailerEmbed } from "@/components/media/trailer-embed";
import { TraktProgressBar } from "@/components/media/trakt-progress-bar";
import { TvProgressTracker } from "@/components/media/tv-progress";
import { WatchProviders } from "@/components/media/watch-providers";
import { WatchedCardRow } from "@/components/media/watched-filter";
import { AnimateIn } from "@/components/ui/animate-in";

import { tmdbBackdropUrl, tmdbPosterUrl } from "@/lib/constants";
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

	return {
		title: title.title,
		description: title.overview.slice(0, 160),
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

	// Title logo — pick the best English logo by vote average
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
	const backdropUrl = tmdbBackdropUrl(title.backdropPath, "original");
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
			}>(`/collection/${title.collection.id}`, undefined, 86400);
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
			{/* ── BACKDROP HERO — 21:9 with slow-zoom + ambient glow ── */}
			<section
				className="group/hero relative w-full overflow-hidden"
				style={{ aspectRatio: "21/9", maxHeight: 560 }}
			>
				{backdropUrl ? (
					<Image
						src={backdropUrl}
						alt={title.title}
						fill
						sizes="100vw"
						className="object-cover object-[center_20%] transition-transform duration-[10s] ease-out group-hover/hero:scale-[1.03]"
						priority
					/>
				) : (
					<div className="h-full w-full bg-gradient-to-br from-accent-purple/20 via-surface to-accent-red/20" />
				)}

				{/* Gradient overlays */}
				<div
					className="absolute inset-0"
					style={{
						background: [
							"linear-gradient(to top, var(--background) 0%, rgba(10,10,22,0.5) 40%, rgba(10,10,22,0.15) 100%)",
							"linear-gradient(to right, rgba(10,10,22,0.6) 0%, transparent 50%)",
						].join(", "),
					}}
				/>

				{/* Ambient glow — bottom left */}
				<div
					className="pointer-events-none absolute bottom-0 left-0 h-[300px] w-[400px] blur-[60px] md:h-[400px] md:w-[500px]"
					style={{
						background:
							"radial-gradient(ellipse at bottom left, var(--accent-purple-glow), transparent 70%)",
					}}
				/>

				{/* Tagline */}
				{title.tagline && (
					<p className="absolute bottom-6 left-4 z-10 max-w-[500px] text-[15px] italic text-text-muted md:left-12">
						&ldquo;{title.tagline}&rdquo;
					</p>
				)}
			</section>

			{/* ── MAIN CONTENT — poster + info grid ── */}
			<div className="relative z-10 mx-auto -mt-20 grid max-w-[1400px] gap-8 overflow-hidden px-4 md:grid-cols-[240px_1fr] md:gap-10 md:px-12">
				{/* Poster — overlaps backdrop */}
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

				{/* Info column */}
				<div className="min-w-0 pt-4 md:pt-[88px]">
					{logoUrl ? (
						<Image
							src={logoUrl}
							alt={title.title}
							width={400}
							height={120}
							className="max-h-[80px] w-auto max-w-[360px] object-contain md:max-h-[100px] md:max-w-[400px]"
							priority
						/>
					) : (
						<h1 className="font-heading text-2xl font-bold leading-[1.1] text-text-primary md:text-[38px]">
							{title.title}
						</h1>
					)}

					{/* Meta line */}
					{(metaParts.length > 0 || title.certification) && (
						<div className="mt-2.5 flex flex-wrap items-center gap-2.5 text-[13px] text-text-muted">
							{metaParts.map((part, i) => (
								<span key={part}>
									{i > 0 && <span className="mr-2.5">·</span>}
									{part}
								</span>
							))}
							{title.certification && (
								<>
									{metaParts.length > 0 && <span>·</span>}
									<span className="rounded border border-text-muted px-2 py-0.5 text-[11px] font-semibold text-text-secondary">
										{title.certification}
									</span>
								</>
							)}
							{title.mediaType === "tv" && title.status && (
								<>
									<span>·</span>
									<TvStatusBadge status={title.status} />
								</>
							)}
						</div>
					)}

					{/* Director / Creator */}
					{title.directors.length > 0 && (
						<p className="mt-2 text-[13px] text-text-muted">
							<span className="text-text-secondary">
								{title.mediaType === "tv" ? "Created by" : "Directed by"}
							</span>{" "}
							{title.directors.map((d, i) => (
								<span key={d.id}>
									{i > 0 && ", "}
									<a href={`/person/${d.id}`} className="text-text-primary hover:text-accent-teal">
										{d.name}
									</a>
								</span>
							))}
						</p>
					)}

					{/* Genre pills */}
					{title.genres.length > 0 && (
						<div className="mt-4 flex flex-wrap gap-1.5">
							{title.genres.map((g) => (
								<span
									key={g}
									className="rounded-full border border-accent-purple/12 bg-accent-purple/8 px-3.5 py-1 text-xs font-medium text-accent-purple"
								>
									{g}
								</span>
							))}
						</div>
					)}

					{/* Ratings */}
					<RatingPills
						ratings={title.ratings}
						variant="detail"
						sources={["imdb", "tomatoes", "metacritic", "letterboxd", "trakt"]}
						className="mt-5"
					/>

					{/* Overview */}
					{title.overview && (
						<div className="mt-7">
							<h3 className="mb-2 text-base font-semibold text-text-primary">Overview</h3>
							<p className="max-w-[640px] text-sm leading-[1.75] text-text-secondary">
								{title.overview}
							</p>
						</div>
					)}

					{/* Budget & Revenue (movies only) */}
					{(title.budget || title.revenue) && (
						<div className="mt-5 flex flex-wrap gap-4 text-[13px]">
							{title.budget ? (
								<div>
									<span className="text-text-muted">Budget </span>
									<span className="font-semibold text-text-primary">
										${(title.budget / 1_000_000).toFixed(0)}M
									</span>
								</div>
							) : null}
							{title.revenue ? (
								<div>
									<span className="text-text-muted">Revenue </span>
									<span className="font-semibold text-text-primary">
										{title.revenue >= 1_000_000_000
											? `$${(title.revenue / 1_000_000_000).toFixed(1)}B`
											: `$${(title.revenue / 1_000_000).toFixed(0)}M`}
									</span>
								</div>
							) : null}
						</div>
					)}

					{/* Collection / Franchise */}
					{title.collection && (
						<p className="mt-3 text-[13px] text-text-muted">
							Part of{" "}
							<span className="font-medium text-accent-purple">{title.collection.name}</span>
						</p>
					)}

					{/* Action buttons — cinematic styled */}
					<div className="mt-6 flex flex-wrap items-center gap-2.5">
						<DiaryForm
							titleId={title.id}
							title={title.title}
							posterPath={title.posterPath}
							mediaType={title.mediaType}
							year={title.year}
						/>
						<AiSummary
							title={title.title}
							year={title.year}
							overview={title.overview}
							genres={title.genres}
						/>
						{title.trailer && <TrailerEmbed trailerUrl={title.trailer} />}
					</div>

					{/* Where to Watch */}
					<div className="mt-8">
						<h3 className="mb-3 text-base font-semibold text-text-primary">Where to Watch</h3>
						<div className="space-y-4">
							{/* RD availability */}
							<div>
								<RdWatchOption titleId={title.id} />
							</div>

							{/* Streaming providers from TMDB/JustWatch */}
							{usProviders && <WatchProviders providers={usProviders} />}

							{/* MDBList fallback */}
							{!usProviders && title.streams.length > 0 && (
								<StreamingBadges streams={title.streams} />
							)}

							{/* Empty state — only if no providers at all (RD still loading won't trigger this) */}
							{!usProviders && title.streams.length === 0 && (
								<p className="text-sm text-text-muted">
									No streaming options found. Check back later or search for availability on{" "}
									<a
										href={`https://www.justwatch.com/us/search?q=${encodeURIComponent(title.title)}`}
										target="_blank"
										rel="noopener noreferrer"
										className="text-accent-teal hover:underline"
									>
										JustWatch
									</a>
									.
								</p>
							)}
						</div>
					</div>
				</div>
			</div>

			{/* ── TRAKT PROGRESS (overall + next episode) ── */}
			{parsed.type === "tv" && (
				<AnimateIn className="mx-auto mt-10 max-w-[1400px] px-4 md:px-12">
					<TraktProgressBar showId={title.id} />
				</AnimateIn>
			)}

			{/* ── TV EPISODE TRACKER ── */}
			{parsed.type === "tv" && tvSeasons.length > 0 && (
				<AnimateIn className="mx-auto mt-10 max-w-[1400px] px-4 md:px-12">
					<TvProgressTracker showId={title.id} seasons={tvSeasons} />
				</AnimateIn>
			)}

			{/* ── CAST CAROUSEL ── */}
			<AnimateIn className="mx-auto mt-10 max-w-[1400px] px-4 md:px-12">
				<CastList cast={title.cast} />
			</AnimateIn>

			{/* ── FRANCHISE / COLLECTION ── */}
			{collectionCards.length > 1 && title.collection && (
				<AnimateIn className="mx-auto mt-10 max-w-[1400px] px-4 md:px-12">
					<HomeCardRow
						title={`${title.collection.name}`}
						items={collectionCards}
						icon="🎬"
						iconColor="purple"
					/>
				</AnimateIn>
			)}

			{/* ── SIMILAR TITLES (watched filtered) ── */}
			{similarCards.length > 0 && (
				<AnimateIn className="mx-auto mt-10 max-w-[1400px] px-4 pb-12 md:px-12">
					<WatchedCardRow items={similarCards} minItems={3} title="You Might Also Like" />
				</AnimateIn>
			)}
		</div>
	);
}

const TV_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
	"Returning Series": { label: "Returning", color: "#00e054" },
	Ended: { label: "Ended", color: "#888" },
	Canceled: { label: "Canceled", color: "#fa320a" },
	"In Production": { label: "In Production", color: "#f5c518" },
	Planned: { label: "Planned", color: "#2e51a2" },
	Pilot: { label: "Pilot", color: "#fc3" },
};

function TvStatusBadge({ status }: { status: string }) {
	const config = TV_STATUS_CONFIG[status] ?? { label: status, color: "#888" };
	return (
		<span
			className="rounded border px-2 py-0.5 text-[11px] font-semibold"
			style={{
				borderColor: `${config.color}40`,
				color: config.color,
			}}
		>
			{config.label}
		</span>
	);
}
