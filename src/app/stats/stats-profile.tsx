"use client";

import { Film, Loader2, LogIn } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { ActDivider } from "@/components/stats/animated-bar";
import { StatsActors } from "@/components/stats/stats-actors";
import { StatsDecades } from "@/components/stats/stats-decades";
import { StatsDirectors } from "@/components/stats/stats-directors";
import { StatsGenres } from "@/components/stats/stats-genres";
import { StatsHeatmap } from "@/components/stats/stats-heatmap";
import { StatsHero } from "@/components/stats/stats-hero";
import { StatsHiddenGems } from "@/components/stats/stats-hidden-gems";
import { StatsMediaSplit } from "@/components/stats/stats-media-split";
import { StatsPatterns } from "@/components/stats/stats-patterns";
import { StatsRadar } from "@/components/stats/stats-radar";
import { StatsRatingDistribution } from "@/components/stats/stats-rating-distribution";
import { StatsScrollProgress } from "@/components/stats/stats-scroll-progress";
import { StatsTopWatched } from "@/components/stats/stats-top-watched";
import { StatsTraktProfile } from "@/components/stats/stats-trakt";
import { StatsYearLinks } from "@/components/stats/stats-year-links";
import { useAuth } from "@/lib/hooks/use-auth";
import { useEnrichedData } from "@/lib/hooks/use-enriched-data";
import { useStatsDiary } from "@/lib/hooks/use-stats-diary";
import {
	aggregateActors,
	aggregateDirectors,
	aggregateGenres,
	calculateStreaks,
	computeDecadeBreakdown,
	computeMediaSplit,
	computeRatingDistribution,
	computeTasteProfile,
	findHiddenGems,
	groupEntriesByTime,
} from "@/lib/stats-utils";

export function StatsProfile() {
	const { isAuthenticated } = useAuth();
	const { entries, loaded } = useStatsDiary();
	const { enrichedData, enrichLoading } = useEnrichedData(entries, loaded);

	const stats = useMemo(() => {
		if (entries.length === 0 || enrichedData.length === 0) return null;

		let totalRuntime = 0;
		for (const item of enrichedData) {
			if (item.runtime) totalRuntime += item.runtime;
		}

		const totalHours = Math.round(totalRuntime / 60);
		const totalDays = Math.round(totalHours / 24);
		const totalMovies = entries.filter((e) => e.mediaType === "movie").length;
		const totalTv = entries.filter((e) => e.mediaType === "tv").length;
		const genreCounts = aggregateGenres(enrichedData);
		const actorCounts = aggregateActors(enrichedData);
		const streaks = calculateStreaks(entries);
		const timeGroups = groupEntriesByTime(entries);

		// Hero backdrop — most-played title that has a backdrop
		const playCountMap = new Map<string, number>();
		for (const e of entries) {
			playCountMap.set(e.titleId, (playCountMap.get(e.titleId) || 0) + 1);
		}
		const heroBg =
			enrichedData
				.filter((e) => e.backdropPath)
				.sort((a, b) => (playCountMap.get(b.titleId) ?? 0) - (playCountMap.get(a.titleId) ?? 0))[0]
				?.backdropPath ?? null;

		// Top 10 most-played titles
		const titleCounts = new Map<
			string,
			{
				titleId: string;
				title: string;
				posterPath: string | null;
				mediaType: string;
				count: number;
			}
		>();
		for (const e of entries) {
			const existing = titleCounts.get(e.titleId);
			if (existing) existing.count++;
			else
				titleCounts.set(e.titleId, {
					titleId: e.titleId,
					title: e.title,
					posterPath: e.posterPath,
					mediaType: e.mediaType,
					count: 1,
				});
		}
		const topTitlesRaw = [...titleCounts.values()].sort((a, b) => b.count - a.count).slice(0, 10);
		const enrichedLookup = new Map(enrichedData.map((e) => [e.titleId, e]));
		const topTitles = topTitlesRaw.map((t) => {
			const enriched = enrichedLookup.get(t.titleId);
			return { ...t, posterPath: enriched?.posterPath || t.posterPath || null };
		});

		// Genre cards with backdrop
		const sortedGenres = [...genreCounts.entries()].sort((a, b) => b[1] - a[1]);
		const genreData = sortedGenres.slice(0, 6).map(([genre, count]) => {
			const best = enrichedData
				.filter((e) => e.genres.includes(genre))
				.sort((a, b) => b.voteAverage - a.voteAverage)[0];
			return { genre, count, backdropPath: best?.backdropPath ?? null };
		});

		// Top actors with photos
		const sortedActors = [...actorCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
		const actorData = sortedActors.map(([name, count]) => {
			let profilePath: string | null = null;
			let personId: number | null = null;
			for (const item of enrichedData) {
				const actor = item.cast.find((c) => c.name === name);
				if (actor) {
					personId = actor.id;
					profilePath = actor.profilePath ?? null;
					if (profilePath) break;
				}
			}
			return { name, count, profilePath, personId };
		});

		// Peak hour/day
		const peakHour = timeGroups.hourCounts.indexOf(Math.max(...timeGroups.hourCounts));
		const peakDay = timeGroups.dayCounts.indexOf(Math.max(...timeGroups.dayCounts));
		const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

		// Years
		const yearCounts = new Map<number, number>();
		for (const e of entries) {
			const y = new Date(e.watchedAt).getFullYear();
			yearCounts.set(y, (yearCounts.get(y) || 0) + 1);
		}
		const years = [...yearCounts.entries()].sort((a, b) => b[0] - a[0]);

		// New stats (C.3)
		const directorData = aggregateDirectors(enrichedData);
		const ratingDistribution = computeRatingDistribution(entries);
		const hiddenGemsRaw = findHiddenGems(entries, enrichedData);
		const hiddenGems = hiddenGemsRaw.map((gem) => {
			const enriched = enrichedLookup.get(gem.entry.titleId);
			return {
				...gem,
				entry: { ...gem.entry, posterPath: enriched?.posterPath || gem.entry.posterPath || null },
			};
		});
		const mediaSplit = computeMediaSplit(entries, enrichedData);
		const decades = computeDecadeBreakdown(entries);
		const tasteProfile = computeTasteProfile(entries, enrichedData);

		return {
			totalEntries: entries.length,
			totalHours,
			totalDays,
			totalMovies,
			totalTv,
			heroBg,
			topTitles,
			genreData,
			actorData,
			directorData,
			ratingDistribution,
			hiddenGems,
			mediaSplit,
			decades,
			tasteProfile,
			streaks,
			peakHour,
			peakDay: dayNames[peakDay],
			hourCounts: timeGroups.hourCounts,
			years: years as [number, number][],
		};
	}, [entries, enrichedData]);

	if (!loaded || (enrichLoading && enrichedData.length === 0)) {
		return (
			<div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
				<Loader2 className="h-4 w-4 animate-spin text-ink-faint" />
				<p className="font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
					Building your cinematic profile...
				</p>
			</div>
		);
	}

	if (entries.length === 0) {
		return (
			<div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
				<Film className="h-16 w-16 text-ink-faint/20" />
				{!isAuthenticated ? (
					<>
						<h1
							className="font-serif text-3xl font-medium italic text-ink md:text-4xl"
							style={{ letterSpacing: "-0.01em" }}
						>
							Connect Trakt to see your stats.
						</h1>
						<p className="max-w-md font-serif text-[15px] italic leading-relaxed text-ink-dim md:text-base">
							Link your Trakt account to import your watch history and build your cinematic profile.
						</p>
						<Link
							href="/settings"
							className="mt-2 inline-flex items-center gap-2 rounded-[2px] border border-brand bg-brand px-5 py-2.5 font-mono text-[11px] tracking-[0.2em] text-background uppercase transition-colors hover:brightness-110"
						>
							<LogIn className="h-4 w-4" />
							Go to Settings
						</Link>
					</>
				) : (
					<>
						<h1
							className="font-serif text-3xl font-medium italic text-ink md:text-4xl"
							style={{ letterSpacing: "-0.01em" }}
						>
							No stats yet.
						</h1>
						<p className="max-w-md font-serif text-[15px] italic leading-relaxed text-ink-dim md:text-base">
							Import your Trakt history in{" "}
							<Link href="/settings" className="text-brand-ink underline">
								Settings
							</Link>{" "}
							to build your cinematic profile.
						</p>
					</>
				)}
			</div>
		);
	}

	if (!stats) return null;

	return (
		<div className="-mt-14 pb-16">
			<StatsScrollProgress />
			<StatsHero
				totalHours={stats.totalHours}
				totalDays={stats.totalDays}
				totalEntries={stats.totalEntries}
				totalMovies={stats.totalMovies}
				totalTv={stats.totalTv}
				maxStreak={stats.streaks.maxStreak}
				heroBg={stats.heroBg}
			/>
			{/* Act I: The Archive — year rail, teleport to any year's story */}
			<StatsYearLinks years={stats.years} entries={entries} />

			<ActDivider color="var(--brand)" label="Act II — The Hall of Fame" />

			{/* Act II: The Hall of Fame — top watched */}
			<StatsTopWatched topTitles={stats.topTitles} />

			<ActDivider color="var(--brand)" label="Act III — Your Taste" />

			{/* Act III: Your Taste */}
			<StatsDirectors directors={stats.directorData} accent="var(--brand)" />
			<StatsGenres genreData={stats.genreData} totalEntries={stats.totalEntries} />
			<StatsActors actorData={stats.actorData} />
			<StatsRadar profile={stats.tasteProfile} accent="var(--brand)" />

			<ActDivider color="var(--brand)" label="Act IV — The Numbers" />

			{/* Act IV: The Numbers */}
			<StatsMediaSplit
				movieHours={stats.mediaSplit.movieHours}
				tvHours={stats.mediaSplit.tvHours}
				movieCount={stats.mediaSplit.movieCount}
				tvCount={stats.mediaSplit.tvCount}
			/>
			<StatsRatingDistribution distribution={stats.ratingDistribution} accent="var(--brand)" />
			<StatsDecades
				decades={stats.decades}
				accent="var(--brand)"
				totalEntries={stats.totalEntries}
			/>

			<StatsTraktProfile />

			<ActDivider label="Act V — The Rhythm" />

			{/* Act V: The Rhythm — cadence patterns + hidden gems */}
			<StatsPatterns
				peakHour={stats.peakHour}
				peakDay={stats.peakDay}
				maxStreak={stats.streaks.maxStreak}
				currentStreak={stats.streaks.currentStreak}
				hourCounts={stats.hourCounts}
			/>
			<StatsHeatmap entries={entries} accent="var(--brand)" />
			<StatsHiddenGems gems={stats.hiddenGems} accent="var(--brand)" />
		</div>
	);
}
