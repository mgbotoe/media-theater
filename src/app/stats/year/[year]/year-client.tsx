"use client";

import { Film, Loader2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActDivider } from "@/components/stats/animated-bar";
import { StatsDecades } from "@/components/stats/stats-decades";
import { StatsDirectors } from "@/components/stats/stats-directors";
import { StatsHiddenGems } from "@/components/stats/stats-hidden-gems";
import { StatsMediaSplit } from "@/components/stats/stats-media-split";
import { StatsRatingDistribution } from "@/components/stats/stats-rating-distribution";
import { StatsScrollProgress } from "@/components/stats/stats-scroll-progress";
import { computeYearStats } from "@/components/stats/year/compute-year-stats";
import { getYearTheme } from "@/components/stats/year/year-themes";
import { YirGenres } from "@/components/stats/year/yir-genres";
import { YirHero } from "@/components/stats/year/yir-hero";
import { YirPersonality } from "@/components/stats/year/yir-personality";
import { YirShareCard } from "@/components/stats/year/yir-share-card";
import { YirSlideshow } from "@/components/stats/year/yir-slideshow";
import { YirTimeline } from "@/components/stats/year/yir-timeline";
import { YirTopTen } from "@/components/stats/year/yir-top-ten";
import { WatchReveal } from "@/components/stats/year/yir-watch-reveal";
import { AnimateIn } from "@/components/ui/animate-in";
import { useEnrichedData } from "@/lib/hooks/use-enriched-data";
import { useStatsDiary } from "@/lib/hooks/use-stats-diary";

export function YearReviewClient({ year }: { year: number }) {
	const { entries, loaded } = useStatsDiary();
	const theme = getYearTheme(year);

	const yearEntries = useMemo(
		() => (loaded ? entries.filter((e) => new Date(e.watchedAt).getFullYear() === year) : []),
		[entries, loaded, year],
	);

	const { enrichedData, enrichLoading } = useEnrichedData(yearEntries, yearEntries.length > 0);
	const stats = useMemo(
		() => computeYearStats(yearEntries, enrichedData),
		[yearEntries, enrichedData],
	);

	// AI review
	const [aiReview, setAiReview] = useState<{
		personality_type: string;
		one_liner?: string;
		deep_read?: string;
		superlatives?: string[];
		prediction?: string;
		narrative?: string;
		fun_facts?: string[];
	} | null>(null);
	const [aiLoading, setAiLoading] = useState(false);
	const aiFetched = useRef(false);

	// Slideshow overlay — opt-in via hero CTA
	const [showReel, setShowReel] = useState(false);

	const fetchAiReview = useCallback(async () => {
		if (!stats || aiFetched.current || yearEntries.length < 5) return;
		aiFetched.current = true;
		setAiLoading(true);
		try {
			// Build rich rating breakdown string
			const ratingBreakdown = stats.ratingDistribution
				.filter((r) => r.count > 0)
				.map((r) => `${r.label}: ${r.count}`)
				.join(", ");

			// Extract unique countries from enriched data
			const countriesSet = new Set<string>();
			for (const e of stats.enrichedMap.values()) {
				for (const c of e.countries) countriesSet.add(c);
			}

			const res = await fetch("/api/ai/year-review", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					year,
					totalWatched: stats.totalPlays,
					movies: stats.totalMovies,
					tvShows: stats.totalTv,
					totalHours: stats.totalHours,
					topGenres: stats.topGenreNames,
					topDirectors: stats.directorData.slice(0, 3).map((d) => d.name),
					topRated: stats.topRatedTitles,
					hiddenGems: stats.hiddenGems.map((g) => g.entry.title),
					ratingBreakdown: ratingBreakdown || "no ratings",
					decadeTop: stats.decades[0]?.decade || "mixed",
					countries: [...countriesSet].slice(0, 10),
					peakMonth: stats.peakMonth,
					movieTvSplit: `${stats.mediaSplit.movieHours}h movies / ${stats.mediaSplit.tvHours}h TV`,
					avgRating:
						stats.avgRating >= 8 ? "enthusiastic" : stats.avgRating >= 6 ? "moderate" : "critical",
				}),
			});
			if (res.ok) {
				const data = await res.json();
				setAiReview(data.review ?? data);
			}
		} catch {
			// silent
		} finally {
			setAiLoading(false);
		}
	}, [stats, yearEntries.length, year]);

	useEffect(() => {
		if (stats && !enrichLoading) fetchAiReview();
	}, [stats, enrichLoading, fetchAiReview]);

	if (!loaded || enrichLoading) {
		return (
			<div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
				<Loader2 className="h-4 w-4 animate-spin text-ink-faint" />
				<p className="font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
					Loading your {year} story...
				</p>
			</div>
		);
	}

	if (!stats || yearEntries.length === 0) {
		return (
			<div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
				<Film className="h-16 w-16 text-ink-faint/20" />
				<h1
					className="font-serif text-3xl font-medium italic text-ink md:text-4xl"
					style={{ letterSpacing: "-0.01em" }}
				>
					No data for {year}.
				</h1>
				<Link
					href="/stats"
					className="font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase hover:text-ink"
				>
					← Back to Stats
				</Link>
			</div>
		);
	}

	const firstBackdrop = stats.firstWatch
		? (stats.enrichedMap.get(stats.firstWatch.titleId)?.backdropPath ?? null)
		: null;

	return (
		<div className="-mt-14 pb-16">
			<StatsScrollProgress color={theme.accent} />
			<YirHero
				year={year}
				accent={theme.accent}
				glow={theme.glow}
				totalPlays={stats.totalPlays}
				totalHours={stats.totalHours}
				uniqueTitles={stats.uniqueTitles}
				backdropPath={firstBackdrop}
			/>

			{/* Play-the-reel CTA — launches fullscreen auto-advance slideshow */}
			<div className="mx-auto -mt-10 mb-16 flex max-w-[900px] justify-center px-6">
				<button
					type="button"
					onClick={() => setShowReel(true)}
					className="inline-flex items-center gap-3 rounded-sm border border-brand bg-brand px-7 py-4 font-mono text-[12px] tracking-[0.22em] text-background uppercase transition-all duration-200 hover:brightness-110"
				>
					<svg
						width="10"
						height="10"
						viewBox="0 0 10 10"
						aria-hidden="true"
						className="fill-current"
					>
						<polygon points="2,1 9,5 2,9" />
					</svg>
					Play the reel
					<span className="text-background/70">→</span>
				</button>
			</div>

			{showReel && (
				<YirSlideshow
					year={year}
					stats={stats}
					aiReview={aiReview}
					onClose={() => setShowReel(false)}
				/>
			)}

			{stats.firstWatch && (
				<AnimateIn>
					<WatchReveal
						entry={stats.firstWatch}
						enrichedMap={stats.enrichedMap}
						label="It all started with"
						accentColor={theme.accent}
					/>
				</AnimateIn>
			)}

			<ActDivider color={theme.accent} label="Act I — Most Played" />

			<YirTopTen
				top10={stats.top10}
				enrichedMap={stats.enrichedMap}
				accent={theme.accent}
				year={year}
			/>
			<StatsDirectors
				directors={stats.directorData}
				accent={theme.accent}
				label={`${year} Directors`}
				heading="The minds behind your year"
			/>
			<YirGenres sortedGenres={stats.sortedGenres} accent={theme.accent} year={year} />

			<ActDivider color={theme.accent} label="Act II — The Numbers" />

			<StatsMediaSplit
				movieHours={stats.mediaSplit.movieHours}
				tvHours={stats.mediaSplit.tvHours}
				movieCount={stats.mediaSplit.movieCount}
				tvCount={stats.mediaSplit.tvCount}
				accent={theme.accent}
			/>
			<StatsRatingDistribution distribution={stats.ratingDistribution} accent={theme.accent} />
			<StatsDecades decades={stats.decades} accent={theme.accent} />

			<ActDivider color={theme.accent} label="Act III — Discoveries" />

			<StatsHiddenGems gems={stats.hiddenGems} accent={theme.accent} />
			<YirTimeline
				monthCounts={stats.monthCounts}
				monthNames={stats.monthNames}
				peakMonth={stats.peakMonth}
				accent={theme.accent}
			/>

			{stats.lastWatch && (
				<AnimateIn>
					<div className="pt-16">
						<WatchReveal
							entry={stats.lastWatch}
							enrichedMap={stats.enrichedMap}
							label="The year ended with"
							accentColor={theme.accent}
						/>
					</div>
				</AnimateIn>
			)}

			<ActDivider color={theme.accent} label="Act IV — The Verdict" />

			<YirPersonality
				aiReview={aiReview}
				aiLoading={aiLoading}
				entryCount={yearEntries.length}
				accent={theme.accent}
				year={year}
				onRetry={() => {
					aiFetched.current = false;
					fetchAiReview();
				}}
			/>

			<YirShareCard
				year={year}
				totalPlays={stats.totalPlays}
				totalHours={stats.totalHours}
				uniqueTitles={stats.uniqueTitles}
				topGenreNames={stats.topGenreNames}
				personalityType={aiReview?.personality_type ?? null}
				accent={theme.accent}
			/>

			<div className="mt-16 text-center">
				<Link
					href="/stats"
					className="font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase hover:text-ink"
				>
					← Back to Your CineVault
				</Link>
			</div>
		</div>
	);
}
