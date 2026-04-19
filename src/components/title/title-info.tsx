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
import type { MediaTitle, Rating } from "@/types/media";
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

/** Normalize source ratings to 0-100 then average. Mirror of hero-banner logic. */
function cineVaultScore(ratings: Rating[]): number | null {
	const normalized = ratings
		.map((r) => {
			if (r.value === null || r.value === undefined) return null;
			switch (r.source) {
				case "imdb":
					return r.value * 10;
				case "letterboxd":
					return r.value * 20;
				case "tomatoes":
				case "metacritic":
				case "trakt":
				case "tmdb":
				case "rogerebert":
				case "myanimelist":
					return r.value;
				default:
					return null;
			}
		})
		.filter((v): v is number => v !== null && Number.isFinite(v));
	if (normalized.length === 0) return null;
	return Math.round(normalized.reduce((s, v) => s + v, 0) / normalized.length);
}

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
	const score = cineVaultScore(title.ratings);

	return (
		<div className="min-w-0 pt-4 md:pt-[88px]">
			{/* Editorial eyebrow — mirrors the person page's FILE pattern */}
			<div className="mb-4 flex items-center gap-2.5 font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase md:mb-5">
				<span className="text-brand-ink">FILE</span>
				<span className="text-brand">·</span>
				<span>{title.mediaType === "tv" ? "Series of record" : "Feature of record"}</span>
			</div>

			{logoUrl ? (
				<Image
					src={logoUrl}
					alt={title.title}
					width={480}
					height={160}
					className="max-h-[90px] w-auto max-w-[400px] object-contain md:max-h-[120px] md:max-w-[460px]"
					priority
				/>
			) : (
				<h1 className="font-serif text-4xl font-medium leading-[0.95] tracking-[-0.02em] text-ink md:text-[56px]">
					{title.title}
				</h1>
			)}

			{/* Tagline — italic serif beat, right below the logo/title */}
			{title.tagline && (
				<p className="mt-4 max-w-[60ch] font-serif text-[16px] italic leading-relaxed text-ink-dim md:text-[18px]">
					&ldquo;{title.tagline}&rdquo;
				</p>
			)}

			{/* Meta line — editorial mono */}
			{(metaParts.length > 0 || title.certification || langName) && (
				<div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-[11px] tracking-[0.16em] text-ink-dim uppercase">
					{metaParts.map((part, i) => (
						<span key={part} className="flex items-center gap-3">
							{i > 0 && <span className="text-ink-whisper">·</span>}
							{part}
						</span>
					))}
					{langName && langName !== "English" && (
						<>
							{metaParts.length > 0 && <span className="text-ink-whisper">·</span>}
							<span>{langName}</span>
						</>
					)}
					{title.certification && (
						<>
							{(metaParts.length > 0 || langName) && <span className="text-ink-whisper">·</span>}
							<span className="rounded-sm border border-rule px-2 py-0.5 text-[10px] text-ink-dim">
								{title.certification}
							</span>
						</>
					)}
					{title.mediaType === "tv" && title.status && (
						<>
							<span className="text-ink-whisper">·</span>
							<TvStatusBadge status={title.status} />
						</>
					)}
				</div>
			)}

			{/* Director / Creator */}
			{title.directors.length > 0 && (
				<p className="mt-3 font-mono text-[11px] tracking-[0.16em] text-ink-faint uppercase">
					<span>{title.mediaType === "tv" ? "Created by" : "Directed by"}</span>{" "}
					{title.directors.map((d, i) => (
						<span key={d.id}>
							{i > 0 && ", "}
							<a
								href={`/person/${d.id}`}
								className="text-ink transition-colors hover:text-brand-ink"
							>
								{d.name}
							</a>
						</span>
					))}
				</p>
			)}

			{/* Genre chips — ink-grey, rule-bordered */}
			{title.genres.length > 0 && (
				<StaggerChildren delayMs={60} className="mt-5 flex flex-wrap gap-1.5">
					{title.genres.map((g) => (
						<span
							key={g}
							className="rounded-sm border border-rule px-3 py-1 font-mono text-[10px] tracking-[0.14em] text-ink-dim uppercase"
						>
							{g}
						</span>
					))}
				</StaggerChildren>
			)}

			{/* CineVault primary score + demoted source pills */}
			{score !== null && (
				<div className="mt-8 flex items-end gap-8">
					<div>
						<div className="font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
							CineVault
						</div>
						<div className="mt-1 font-serif text-6xl font-medium leading-none text-brand-ink tabular-nums md:text-7xl">
							{score}
						</div>
					</div>
					{title.ratings.length > 0 && (
						<div className="pb-2">
							<div className="mb-1.5 font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
								Sources
							</div>
							<RatingPills
								ratings={title.ratings}
								sources={["imdb", "tomatoes", "metacritic", "letterboxd", "trakt"]}
								className="opacity-75"
							/>
						</div>
					)}
				</div>
			)}

			{score === null && title.ratings.length > 0 && (
				<RatingPills
					ratings={title.ratings}
					variant="detail"
					sources={["imdb", "tomatoes", "metacritic", "letterboxd", "trakt"]}
					className="mt-6"
				/>
			)}

			{/* Overview — capped for readable line length (narrow editorial beat) */}
			{title.overview && (
				<div className="mt-8">
					<h3 className="mb-3 font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
						Overview
					</h3>
					<p className="max-w-[65ch] text-[15px] leading-[1.75] text-ink-2">{title.overview}</p>
				</div>
			)}

			{title.collection && (
				<p className="mt-6 font-mono text-[11px] tracking-[0.16em] text-ink-dim uppercase">
					Part of <span className="text-brand-ink">{title.collection.name}</span>
				</p>
			)}

			{/* ── Utility zone — full-width stretched rows (wide editorial rhythm) ── */}

			{/* KPI ledger — 4-col full width */}
			<TitleLedger title={title} tvDetails={tvDetails} />

			{/* Actions — 4 buttons equal-share across the full info width.
			    [&>*]:w-full + [&_button]:w-full forces the button components (which have
			    natural widths) to stretch to their grid cell. */}
			<div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4 [&>*]:w-full [&_button]:w-full [&_a]:w-full">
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

			{/* Where to stream — full-width strip: heading + providers inline */}
			<div className="mt-10 grid gap-5 border-t border-rule pt-6 md:grid-cols-[180px_1fr] md:gap-6">
				<h3 className="font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
					Where to stream
				</h3>
				<div className="space-y-4">
					<RdWatchOption titleId={title.id} />
					{usProviders && <WatchProviders providers={usProviders} />}
					{!usProviders && title.streams.length > 0 && <StreamingBadges streams={title.streams} />}
					{!usProviders && title.streams.length === 0 && (
						<p className="font-serif text-[14px] italic text-ink-dim">
							No streaming options found. Try{" "}
							<a
								href={`https://www.justwatch.com/us/search?q=${encodeURIComponent(title.title)}`}
								target="_blank"
								rel="noopener noreferrer"
								className="text-brand-ink hover:underline"
							>
								JustWatch
							</a>
							.
						</p>
					)}
				</div>
			</div>

			{/* External links — full-width strip */}
			<div className="mt-8 grid gap-5 border-t border-rule pt-6 md:grid-cols-[180px_1fr] md:gap-6">
				<h3 className="font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
					External
				</h3>
				<TitleExternalLinks ids={title.ids} mediaType={title.mediaType} />
			</div>
		</div>
	);
}

function TitleLedger({
	title,
	tvDetails,
}: {
	title: MediaTitle;
	tvDetails: { number_of_seasons: number; number_of_episodes: number } | null;
}) {
	const isMovie = title.mediaType === "movie";
	const runtime = title.runtime
		? `${Math.floor(title.runtime / 60)}h ${title.runtime % 60}m`
		: null;

	const money = (n: number): string => {
		if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(1)}B`;
		if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(0)}M`;
		return `$${n.toLocaleString()}`;
	};

	return (
		<div className="mt-8 grid grid-cols-2 gap-6 border-t border-rule pt-6 md:grid-cols-4 md:gap-10">
			<Kpi label={isMovie ? "Runtime" : "Per Episode"} value={runtime ?? "—"} />
			{isMovie ? (
				<>
					<Kpi
						label="Budget"
						value={title.budget ? money(title.budget) : "—"}
						sub={title.budget ? "" : "not disclosed"}
					/>
					<Kpi
						label="Revenue"
						value={title.revenue ? money(title.revenue) : "—"}
						sub={
							title.revenue && title.budget
								? `${(title.revenue / title.budget).toFixed(1)}× BUDGET`
								: title.revenue
									? "box office"
									: "unreported"
						}
						highlight={!!(title.revenue && title.budget && title.revenue > title.budget * 2)}
					/>
					<Kpi label="Released" value={title.year ? String(title.year) : "—"} />
				</>
			) : (
				<>
					<Kpi label="Seasons" value={tvDetails ? String(tvDetails.number_of_seasons) : "—"} />
					<Kpi
						label="Episodes"
						value={tvDetails ? String(tvDetails.number_of_episodes) : "—"}
						highlight
					/>
					<Kpi label="First Aired" value={title.year ? String(title.year) : "—"} />
				</>
			)}
		</div>
	);
}

function Kpi({
	label,
	value,
	sub,
	highlight,
}: {
	label: string;
	value: string;
	sub?: string;
	highlight?: boolean;
}) {
	return (
		<div>
			<div className="font-mono text-[9px] tracking-[0.2em] text-ink-faint uppercase">{label}</div>
			<div
				className={`mt-1.5 font-serif text-3xl font-medium tabular-nums md:text-4xl ${
					highlight ? "text-brand-ink" : "text-ink"
				}`}
			>
				{value}
			</div>
			{sub && (
				<div className="mt-1 font-mono text-[9px] tracking-[0.16em] text-ink-faint uppercase">
					{sub}
				</div>
			)}
		</div>
	);
}
