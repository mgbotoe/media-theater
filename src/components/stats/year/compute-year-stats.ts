import type { EnrichedDiaryEntry } from "@/app/api/stats/enrich/route";
import type { DiaryEntry } from "@/lib/hooks/use-diary";
import { EMOJI_SCORES } from "@/lib/ratings";
import {
	aggregateDirectors,
	aggregateGenres,
	computeDecadeBreakdown,
	computeMediaSplit,
	computeRatingDistribution,
	findHiddenGems,
	getTopGenres,
} from "@/lib/stats-utils";

const MONTH_NAMES = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
];

export interface YearStats {
	totalPlays: number;
	totalHours: number;
	totalMovies: number;
	totalTv: number;
	uniqueTitles: number;
	firstWatch: DiaryEntry;
	lastWatch: DiaryEntry;
	top10: { entry: DiaryEntry; count: number }[];
	topGenreNames: string[];
	topRatedTitles: string[];
	avgRating: number;
	monthCounts: number[];
	monthNames: string[];
	peakMonth: string;
	sortedGenres: [string, number][];
	enrichedMap: Map<string, EnrichedDiaryEntry>;
	directorData: { name: string; id: number; profilePath: string | null; count: number }[];
	ratingDistribution: { emoji: string; label: string; count: number }[];
	hiddenGems: { entry: DiaryEntry; imdbScore: number }[];
	mediaSplit: { movieHours: number; tvHours: number; movieCount: number; tvCount: number };
	decades: { decade: string; count: number }[];
}

export function computeYearStats(
	yearEntries: DiaryEntry[],
	enrichedData: EnrichedDiaryEntry[],
): YearStats | null {
	if (yearEntries.length === 0) return null;

	const enrichedMap = new Map<string, EnrichedDiaryEntry>();
	for (const item of enrichedData) {
		enrichedMap.set(item.titleId, item);
	}

	// Count runtime per play (diary entry), not per unique title
	let totalRuntime = 0;
	for (const entry of yearEntries) {
		const enriched = enrichedMap.get(entry.titleId);
		if (enriched?.runtime) totalRuntime += enriched.runtime;
	}
	const totalHours = Math.round(totalRuntime / 60);
	const uniqueTitles = new Set(yearEntries.map((e) => e.titleId)).size;
	const genreCounts = aggregateGenres(enrichedData);
	const topGenreNames = getTopGenres(enrichedMap, 5);

	const sorted = [...yearEntries].sort(
		(a, b) => new Date(a.watchedAt).getTime() - new Date(b.watchedAt).getTime(),
	);

	// Top 10 most-played
	const titleCounts = new Map<string, { entry: DiaryEntry; count: number }>();
	for (const e of yearEntries) {
		const existing = titleCounts.get(e.titleId);
		if (existing) existing.count++;
		else titleCounts.set(e.titleId, { entry: e, count: 1 });
	}
	const top10 = [...titleCounts.values()].sort((a, b) => b.count - a.count).slice(0, 10);

	// Top rated by emoji
	const ratedEntries = yearEntries
		.filter((e) => e.rating && EMOJI_SCORES[e.rating] !== undefined)
		.sort((a, b) => (EMOJI_SCORES[b.rating] ?? 0) - (EMOJI_SCORES[a.rating] ?? 0));
	const topRatedTitles = ratedEntries.slice(0, 5).map((e) => e.title);
	const ratingScores = ratedEntries.map((e) => EMOJI_SCORES[e.rating] ?? 5);
	const avgRating =
		ratingScores.length > 0 ? ratingScores.reduce((a, b) => a + b, 0) / ratingScores.length : 5;

	// Monthly
	const monthCounts = Array(12).fill(0) as number[];
	for (const e of yearEntries) monthCounts[new Date(e.watchedAt).getMonth()]++;
	const peakMonth = MONTH_NAMES[monthCounts.indexOf(Math.max(...monthCounts))];

	const sortedGenres = [...genreCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);

	// New stats (C.3)
	const directorData = aggregateDirectors(enrichedData);
	const ratingDistribution = computeRatingDistribution(yearEntries);
	const hiddenGems = findHiddenGems(yearEntries, enrichedData);
	const mediaSplit = computeMediaSplit(yearEntries, enrichedData);
	const decades = computeDecadeBreakdown(yearEntries);

	return {
		totalPlays: yearEntries.length,
		totalHours,
		totalMovies: yearEntries.filter((e) => e.mediaType === "movie").length,
		totalTv: yearEntries.filter((e) => e.mediaType === "tv").length,
		uniqueTitles,
		firstWatch: sorted[0],
		lastWatch: sorted[sorted.length - 1],
		top10,
		topGenreNames,
		topRatedTitles,
		avgRating,
		monthCounts,
		monthNames: MONTH_NAMES,
		peakMonth,
		sortedGenres,
		enrichedMap,
		directorData,
		ratingDistribution,
		hiddenGems,
		mediaSplit,
		decades,
	};
}
