import { AiSummary } from "@/components/media/ai-summary";
import { DiaryForm } from "@/components/media/diary-form";
import { RdWatchOption } from "@/components/media/rd-watch-option";
import { StreamingBadges } from "@/components/media/streaming-badge";
import { TrailerEmbed } from "@/components/media/trailer-embed";
import { WatchProviders } from "@/components/media/watch-providers";
import { TitleExternalLinks } from "@/components/title/title-external-links";
import { ConvinceButton } from "@/components/vote/convince-button";
import type { MediaTitle } from "@/types/media";
import type { TmdbRegionProviders } from "@/types/tmdb";

interface TitleRailProps {
	title: MediaTitle;
	usProviders: TmdbRegionProviders | null;
	tvDetails: { number_of_seasons: number; number_of_episodes: number } | null;
}

/**
 * Right-rail utility column — action buttons, KPI ledger, where to stream,
 * external links. Lives in the 3rd grid column on desktop; stacks below the
 * main info column on mobile/tablet (grid auto-reflow).
 */
export function TitleRail({ title, usProviders, tvDetails }: TitleRailProps) {
	return (
		<aside className="flex flex-col gap-8 lg:pt-[88px]">
			{/* Actions */}
			<div className="flex flex-wrap items-center gap-2.5">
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

			{/* KPI ledger */}
			<RailLedger title={title} tvDetails={tvDetails} />

			{/* Where to watch */}
			<div>
				<h3 className="mb-4 font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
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

			{/* External links */}
			<div>
				<h3 className="mb-4 font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
					External
				</h3>
				<TitleExternalLinks ids={title.ids} mediaType={title.mediaType} />
			</div>
		</aside>
	);
}

function RailLedger({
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
		<div className="grid grid-cols-2 gap-5 border-y border-rule py-5">
			<Kpi label={isMovie ? "Runtime" : "Per Episode"} value={runtime ?? "—"} />
			{isMovie ? (
				<>
					<Kpi label="Released" value={title.year ? String(title.year) : "—"} />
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
				</>
			) : (
				<>
					<Kpi label="First Aired" value={title.year ? String(title.year) : "—"} />
					<Kpi label="Seasons" value={tvDetails ? String(tvDetails.number_of_seasons) : "—"} />
					<Kpi
						label="Episodes"
						value={tvDetails ? String(tvDetails.number_of_episodes) : "—"}
						highlight
					/>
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
				className={`mt-1 font-serif text-2xl font-medium tabular-nums ${
					highlight ? "text-brand-ink" : "text-ink"
				}`}
			>
				{value}
			</div>
			{sub && (
				<div className="mt-0.5 font-mono text-[9px] tracking-[0.16em] text-ink-faint uppercase">
					{sub}
				</div>
			)}
		</div>
	);
}
