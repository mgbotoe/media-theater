"use client";

import { BarChart3, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { EnrichedDiaryEntry } from "@/app/api/stats/enrich/route";
import { useDiary } from "@/lib/hooks/use-diary";
import { EMOJI_SCORES } from "@/lib/ratings";
import { type StatsTab, StatsTabs } from "./stats-tabs";
import { OverviewTab } from "./tabs/overview-tab";
import { PatternsTab } from "./tabs/patterns-tab";
import { RatingsTab } from "./tabs/ratings-tab";
import { YearReviewTab } from "./tabs/year-review-tab";

export function StatsClient() {
	const { entries, loaded } = useDiary();
	const [enrichedData, setEnrichedData] = useState<EnrichedDiaryEntry[]>([]);
	const [enrichLoading, setEnrichLoading] = useState(false);
	const [activeTab, setActiveTab] = useState<StatsTab>("overview");

	useEffect(() => {
		if (!loaded || entries.length === 0) return;

		async function fetchEnriched() {
			setEnrichLoading(true);
			try {
				const res = await fetch("/api/stats/enrich", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						titleIds: entries.slice(0, 50).map((e) => e.titleId),
					}),
				});
				if (res.ok) {
					const data: { entries: EnrichedDiaryEntry[] } = await res.json();
					setEnrichedData(data.entries);
				}
			} catch {
				// silently fail enrichment
			} finally {
				setEnrichLoading(false);
			}
		}

		fetchEnriched();
	}, [loaded, entries]);

	const enhancedStats = useMemo(() => {
		if (enrichedData.length === 0) return null;

		let totalRuntime = 0;
		const genreCounts = new Map<string, number>();
		const actorCounts = new Map<string, number>();
		let criticScoreSum = 0;
		let criticScoreCount = 0;

		for (const item of enrichedData) {
			if (item.runtime) totalRuntime += item.runtime;
			for (const genre of item.genres) genreCounts.set(genre, (genreCounts.get(genre) || 0) + 1);
			for (const actor of item.cast)
				actorCounts.set(actor.name, (actorCounts.get(actor.name) || 0) + 1);
			if (item.voteAverage > 0) {
				criticScoreSum += item.voteAverage;
				criticScoreCount++;
			}
		}

		let userScoreSum = 0;
		let userScoreCount = 0;
		for (const entry of entries) {
			const score = EMOJI_SCORES[entry.rating];
			if (score) {
				userScoreSum += score;
				userScoreCount++;
			}
		}

		return {
			totalRuntime,
			genreCounts,
			actorCounts,
			avgCriticRating: criticScoreCount > 0 ? criticScoreSum / criticScoreCount : 0,
			avgUserRating: userScoreCount > 0 ? userScoreSum / userScoreCount : 0,
		};
	}, [enrichedData, entries]);

	const streaks = useMemo(() => {
		const sortedDates = [
			...new Set(entries.map((e) => new Date(e.watchedAt).toISOString().split("T")[0])),
		].sort();
		let currentStreak = sortedDates.length > 0 ? 1 : 0;
		let maxStreak = sortedDates.length > 0 ? 1 : 0;
		for (let i = 1; i < sortedDates.length; i++) {
			const diff =
				(new Date(sortedDates[i]).getTime() - new Date(sortedDates[i - 1]).getTime()) / 86400000;
			if (diff === 1) {
				currentStreak++;
				maxStreak = Math.max(maxStreak, currentStreak);
			} else {
				currentStreak = 1;
			}
		}
		const today = new Date().toISOString().split("T")[0];
		const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
		const lastDate = sortedDates[sortedDates.length - 1];
		const isActive = lastDate === today || lastDate === yesterday;
		return {
			maxStreak,
			currentStreak: isActive ? currentStreak : 0,
		};
	}, [entries]);

	if (!loaded) {
		return (
			<div className="mx-auto max-w-7xl px-4 py-6 md:px-8">
				<p className="text-text-muted">Loading stats...</p>
			</div>
		);
	}

	if (entries.length === 0) {
		return (
			<div className="mx-auto max-w-7xl px-4 py-6 md:px-8">
				<div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
					<BarChart3 className="h-12 w-12 text-text-muted" />
					<h2 className="font-heading text-xl font-bold text-text-primary">No stats yet</h2>
					<p className="max-w-md text-text-secondary">
						Connect Trakt or log titles to start seeing stats here.
					</p>
					<Link
						href="/search"
						className="mt-2 inline-flex items-center gap-2 rounded-lg bg-surface-raised px-4 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-border"
					>
						<Search className="h-4 w-4" />
						Find Something to Watch
					</Link>
				</div>
			</div>
		);
	}

	return (
		<div className="mx-auto max-w-7xl px-4 py-6 md:px-8">
			<div className="mb-6 flex items-center gap-3">
				<BarChart3 className="h-6 w-6 text-accent-gold" />
				<h1 className="font-heading text-2xl font-bold text-text-primary">Your Stats</h1>
			</div>

			<div className="mb-8">
				<StatsTabs activeTab={activeTab} onTabChange={setActiveTab} />
			</div>

			{enrichLoading && <p className="mb-4 text-sm text-text-muted">Loading enhanced stats...</p>}

			{activeTab === "overview" && (
				<OverviewTab
					entries={entries}
					enrichedData={enrichedData}
					totalRuntime={enhancedStats?.totalRuntime ?? 0}
					genreCounts={enhancedStats?.genreCounts ?? new Map()}
					actorCounts={enhancedStats?.actorCounts ?? new Map()}
					maxStreak={streaks.maxStreak}
					currentStreak={streaks.currentStreak}
				/>
			)}
			{activeTab === "ratings" && (
				<RatingsTab
					entries={entries}
					avgUserRating={enhancedStats?.avgUserRating ?? 0}
					avgCriticRating={enhancedStats?.avgCriticRating ?? 0}
				/>
			)}
			{activeTab === "patterns" && <PatternsTab entries={entries} />}
			{activeTab === "year-review" && (
				<YearReviewTab entries={entries} enrichedData={enrichedData} />
			)}
		</div>
	);
}
