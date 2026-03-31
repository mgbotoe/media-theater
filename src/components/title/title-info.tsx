import Image from "next/image";

import { AiSummary } from "@/components/media/ai-summary";
import { DiaryForm } from "@/components/media/diary-form";
import { RatingPills } from "@/components/media/rating-badge";
import { RdWatchOption } from "@/components/media/rd-watch-option";
import { StreamingBadges } from "@/components/media/streaming-badge";
import { TrailerEmbed } from "@/components/media/trailer-embed";
import { WatchProviders } from "@/components/media/watch-providers";
import { TitleExternalLinks } from "@/components/title/title-external-links";
import { TvStatusBadge } from "@/components/title/tv-status-badge";
import { StaggerChildren } from "@/components/ui/stagger-children";
import { ConvinceButton } from "@/components/vote/convince-button";
import type { MediaTitle } from "@/types/media";
import type { TmdbRegionProviders } from "@/types/tmdb";

/** ISO 639-1 → display name (common languages) */
const LANG_NAMES: Record<string, string> = {
	en: "English",
	es: "Spanish",
	fr: "French",
	de: "German",
	it: "Italian",
	ja: "Japanese",
	ko: "Korean",
	zh: "Chinese",
	hi: "Hindi",
	pt: "Portuguese",
	ru: "Russian",
	ar: "Arabic",
	sv: "Swedish",
	da: "Danish",
	no: "Norwegian",
	fi: "Finnish",
	nl: "Dutch",
	pl: "Polish",
	tr: "Turkish",
	th: "Thai",
	id: "Indonesian",
};

interface TitleInfoProps {
	title: MediaTitle;
	logoUrl: string | null;
	metaParts: string[];
	usProviders: TmdbRegionProviders | null;
	tvDetails: { number_of_seasons: number; number_of_episodes: number } | null;
}

export function TitleInfo({ title, logoUrl, metaParts, usProviders, tvDetails }: TitleInfoProps) {
	const langName = title.language
		? (LANG_NAMES[title.language] ?? title.language.toUpperCase())
		: null;

	return (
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
			{(metaParts.length > 0 || title.certification || langName) && (
				<div className="mt-2.5 flex flex-wrap items-center gap-2.5 text-[13px] text-text-muted">
					{metaParts.map((part, i) => (
						<span key={part}>
							{i > 0 && <span className="mr-2.5">·</span>}
							{part}
						</span>
					))}
					{langName && langName !== "English" && (
						<>
							{metaParts.length > 0 && <span>·</span>}
							<span>{langName}</span>
						</>
					)}
					{title.certification && (
						<>
							{(metaParts.length > 0 || langName) && <span>·</span>}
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
				<StaggerChildren delayMs={60} className="mt-4 flex flex-wrap gap-1.5">
					{title.genres.map((g) => (
						<span
							key={g}
							className="rounded-full border border-accent-purple/12 bg-accent-purple/8 px-3.5 py-1 text-xs font-medium text-accent-purple"
						>
							{g}
						</span>
					))}
				</StaggerChildren>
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
					Part of <span className="font-medium text-accent-purple">{title.collection.name}</span>
				</p>
			)}

			{/* Action buttons */}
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
				<ConvinceButton titleId={title.id} />
				{title.trailer && <TrailerEmbed trailerUrl={title.trailer} />}
			</div>

			{/* External links */}
			<div className="mt-4">
				<TitleExternalLinks ids={title.ids} mediaType={title.mediaType} />
			</div>

			{/* Where to Watch */}
			<div className="mt-8">
				<h3 className="mb-3 text-base font-semibold text-text-primary">Where to Watch</h3>
				<div className="space-y-4">
					<div>
						<RdWatchOption titleId={title.id} />
					</div>
					{usProviders && <WatchProviders providers={usProviders} />}
					{!usProviders && title.streams.length > 0 && <StreamingBadges streams={title.streams} />}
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
	);
}
