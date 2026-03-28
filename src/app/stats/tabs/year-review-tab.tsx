"use client";

import { useMemo, useState } from "react";
import type { EnrichedDiaryEntry } from "@/app/api/stats/enrich/route";
import type { DiaryEntry } from "@/lib/hooks/use-diary";
import { EMOJI_RATINGS, EMOJI_SCORES } from "@/lib/ratings";
import { AiReview } from "../year-review/ai-review";
import { FirstLastWatch } from "../year-review/first-last-watch";
import { GenreBreakdown } from "../year-review/genre-breakdown";
import { HeroSummary } from "../year-review/hero-summary";
import { MonthlyActivity } from "../year-review/monthly-activity";
import { RatingAnalysis } from "../year-review/rating-analysis";
import { StreaksRecords } from "../year-review/streaks-records";
import { TopActors } from "../year-review/top-actors";
import { TopMovies } from "../year-review/top-movies";
import { TopShows } from "../year-review/top-shows";
import type { YearReviewData } from "../year-review/types";
import { WatchPatterns } from "../year-review/watch-patterns";
import { YearHeatmap } from "../year-review/year-heatmap";

interface YearReviewTabProps {
	entries: DiaryEntry[];
	enrichedData: EnrichedDiaryEntry[];
}

export function YearReviewTab({ entries, enrichedData }: YearReviewTabProps) {
	const years = useMemo(() => {
		const set = new Set<number>();
		for (const e of entries) set.add(new Date(e.watchedAt).getFullYear());
		return [...set].sort((a, b) => b - a);
	}, [entries]);

	const [selectedYear, setSelectedYear] = useState(() => years[0] ?? new Date().getFullYear());

	const yearEntries = useMemo(
		() => entries.filter((e) => new Date(e.watchedAt).getFullYear() === selectedYear),
		[entries, selectedYear],
	);

	const data = useMemo((): YearReviewData => {
		const enrichedMap = new Map<string, EnrichedDiaryEntry>();
		const yearTitleIds = new Set(yearEntries.map((e) => e.titleId));
		for (const e of enrichedData) {
			if (yearTitleIds.has(e.titleId)) enrichedMap.set(e.titleId, e);
		}

		const sorted = [...yearEntries].sort(
			(a, b) => new Date(a.watchedAt).getTime() - new Date(b.watchedAt).getTime(),
		);
		const firstWatch = sorted[0] ? toWatchItem(sorted[0]) : null;
		const lastWatch = sorted.length > 1 ? toWatchItem(sorted[sorted.length - 1]) : null;

		const monthlyPlays = new Array<number>(12).fill(0);
		const dayOfWeekCounts = new Array<number>(7).fill(0);
		const hourCounts = new Array<number>(24).fill(0);
		const titlePlayCounts = new Map<string, { entry: DiaryEntry; count: number }>();

		for (const e of yearEntries) {
			const d = new Date(e.watchedAt);
			monthlyPlays[d.getMonth()]++;
			dayOfWeekCounts[d.getDay()]++;
			hourCounts[d.getHours()]++;
			const existing = titlePlayCounts.get(e.titleId);
			if (existing) {
				existing.count++;
			} else {
				titlePlayCounts.set(e.titleId, { entry: e, count: 1 });
			}
		}

		const peakMonthIndex = monthlyPlays.indexOf(Math.max(...monthlyPlays));

		const moviePlays = [...titlePlayCounts.values()]
			.filter((t) => t.entry.mediaType === "movie")
			.sort((a, b) => b.count - a.count);
		const tvPlays = [...titlePlayCounts.values()]
			.filter((t) => t.entry.mediaType === "tv")
			.sort((a, b) => b.count - a.count);

		const topMovies = moviePlays.slice(0, 5).map((t) => ({
			titleId: t.entry.titleId,
			title: t.entry.title,
			posterPath: t.entry.posterPath,
			playCount: t.count,
			mediaType: t.entry.mediaType,
		}));
		const topShows = tvPlays.slice(0, 5).map((t) => ({
			titleId: t.entry.titleId,
			title: t.entry.title,
			posterPath: t.entry.posterPath,
			playCount: t.count,
			mediaType: t.entry.mediaType,
		}));

		// Genre + runtime
		const genreMap = new Map<string, { count: number; minutes: number }>();
		const actorMap = new Map<string, number>();
		let totalRuntime = 0;
		for (const [titleId] of titlePlayCounts) {
			const enriched = enrichedMap.get(titleId);
			if (!enriched) continue;
			if (enriched.runtime) totalRuntime += enriched.runtime;
			for (const g of enriched.genres) {
				const prev = genreMap.get(g) ?? { count: 0, minutes: 0 };
				genreMap.set(g, {
					count: prev.count + 1,
					minutes: prev.minutes + (enriched.runtime ?? 0),
				});
			}
			for (const a of enriched.cast) {
				actorMap.set(a.name, (actorMap.get(a.name) ?? 0) + 1);
			}
		}
		const genreBreakdown = [...genreMap.entries()]
			.sort((a, b) => b[1].count - a[1].count)
			.slice(0, 8)
			.map(([name, d]) => ({
				name,
				count: d.count,
				hours: d.minutes / 60,
			}));
		const topActors = [...actorMap.entries()]
			.sort((a, b) => b[1] - a[1])
			.slice(0, 5)
			.map(([name, count]) => ({ name, count }));

		// Ratings
		const ratingDistribution = EMOJI_RATINGS.map((r) => ({
			emoji: r.emoji,
			label: r.label,
			score: r.score,
			count: yearEntries.filter((e) => e.rating === r.emoji).length,
		}));
		const ratedEntries = yearEntries.filter((e) => EMOJI_SCORES[e.rating]);
		const avgRatingScore =
			ratedEntries.length > 0
				? ratedEntries.reduce((sum, e) => sum + (EMOJI_SCORES[e.rating] ?? 0), 0) /
					ratedEntries.length
				: 0;
		const sortedByRating = [...ratedEntries].sort(
			(a, b) => (EMOJI_SCORES[b.rating] ?? 0) - (EMOJI_SCORES[a.rating] ?? 0),
		);
		const highestRated = sortedByRating[0] ? toWatchItem(sortedByRating[0]) : null;
		const lowestRated =
			sortedByRating.length > 1 ? toWatchItem(sortedByRating[sortedByRating.length - 1]) : null;

		// Streaks
		const dateCounts = new Map<string, number>();
		for (const e of yearEntries) {
			const d = new Date(e.watchedAt).toISOString().split("T")[0];
			dateCounts.set(d, (dateCounts.get(d) ?? 0) + 1);
		}
		const sortedDates = [...dateCounts.keys()].sort();
		let longestStreak = sortedDates.length > 0 ? 1 : 0;
		let streak = 1;
		for (let i = 1; i < sortedDates.length; i++) {
			const diff =
				(new Date(sortedDates[i]).getTime() - new Date(sortedDates[i - 1]).getTime()) / 86400000;
			if (diff === 1) {
				streak++;
				longestStreak = Math.max(longestStreak, streak);
			} else {
				streak = 1;
			}
		}
		let mostInOneDay = 0;
		let mostInOneDayDate: string | null = null;
		for (const [date, count] of dateCounts) {
			if (count > mostInOneDay) {
				mostInOneDay = count;
				mostInOneDayDate = date;
			}
		}
		const rewatchCandidates = [...titlePlayCounts.values()]
			.filter((t) => t.count > 1)
			.sort((a, b) => b.count - a.count);
		const mostRewatched = rewatchCandidates[0]
			? { title: rewatchCandidates[0].entry.title, count: rewatchCandidates[0].count }
			: null;

		const totalMovies = yearEntries.filter((e) => e.mediaType === "movie").length;
		const totalTv = yearEntries.filter((e) => e.mediaType === "tv").length;

		return {
			year: selectedYear,
			totalPlays: yearEntries.length,
			totalMovies,
			totalTv,
			totalHours: Math.round(totalRuntime / 60),
			firstWatch,
			lastWatch,
			monthlyPlays,
			peakMonthIndex,
			dayOfWeekCounts,
			hourCounts,
			topMovies,
			topShows,
			genreBreakdown,
			topActors,
			ratingDistribution,
			avgRatingScore,
			highestRated,
			lowestRated,
			longestStreak,
			mostInOneDay,
			mostInOneDayDate,
			mostRewatched,
			topGenreNames: genreBreakdown.slice(0, 5).map((g) => g.name),
			topRatedTitles: sortedByRating.slice(0, 5).map((e) => e.title),
			avgRatingVerdict:
				avgRatingScore >= 8 ? "enthusiastic" : avgRatingScore >= 6 ? "moderate" : "critical",
		};
	}, [yearEntries, enrichedData, selectedYear]);

	if (entries.length < 5) {
		return (
			<div className="flex min-h-[30vh] items-center justify-center">
				<p className="text-text-muted">Watch at least 5 titles to unlock Year in Review.</p>
			</div>
		);
	}

	return (
		<div className="space-y-10">
			<HeroSummary
				year={data.year}
				years={years}
				totalPlays={data.totalPlays}
				totalMovies={data.totalMovies}
				totalTv={data.totalTv}
				totalHours={data.totalHours}
				onYearChange={setSelectedYear}
			/>
			<FirstLastWatch firstWatch={data.firstWatch} lastWatch={data.lastWatch} />
			<MonthlyActivity monthlyPlays={data.monthlyPlays} peakMonthIndex={data.peakMonthIndex} />
			<WatchPatterns dayOfWeekCounts={data.dayOfWeekCounts} hourCounts={data.hourCounts} />
			<TopMovies movies={data.topMovies} />
			<TopShows shows={data.topShows} />
			<GenreBreakdown genreBreakdown={data.genreBreakdown} />
			<TopActors actors={data.topActors} />
			<RatingAnalysis
				ratingDistribution={data.ratingDistribution}
				avgRatingScore={data.avgRatingScore}
				highestRated={data.highestRated}
				lowestRated={data.lowestRated}
			/>
			<YearHeatmap entries={yearEntries} year={selectedYear} />
			<StreaksRecords
				longestStreak={data.longestStreak}
				mostInOneDay={data.mostInOneDay}
				mostInOneDayDate={data.mostInOneDayDate}
				mostRewatched={data.mostRewatched}
			/>
			<AiReview
				year={data.year}
				totalWatched={data.totalPlays}
				movies={data.totalMovies}
				tvShows={data.totalTv}
				topGenres={data.topGenreNames}
				topRated={data.topRatedTitles}
				avgRating={data.avgRatingVerdict}
			/>
		</div>
	);
}

function toWatchItem(entry: DiaryEntry) {
	return {
		titleId: entry.titleId,
		title: entry.title,
		posterPath: entry.posterPath,
		watchedAt: entry.watchedAt,
		rating: entry.rating,
		mediaType: entry.mediaType,
	};
}
