"use client";

import { BarChart3, Clock, Film, Flame, Search, Star, Tv } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useDiary } from "@/lib/hooks/use-diary";
import { cn } from "@/lib/utils";
import { GenreChart } from "./components/genre-chart";
import { TasteComparison } from "./components/taste-comparison";
import { TopActors } from "./components/top-actors";
import { YearReview } from "./components/year-review";

const EMOJI_LABELS: Record<string, string> = {
	"\u{1F929}": "Masterpiece",
	"\u{1F60D}": "Loved it",
	"\u{1F60A}": "Enjoyed it",
	"\u{1F610}": "It was okay",
	"\u{1F634}": "Boring",
	"\u{1F624}": "Disliked it",
};

const EMOJI_SCORES: Record<string, number> = {
	"\u{1F929}": 10,
	"\u{1F60D}": 8,
	"\u{1F60A}": 7,
	"\u{1F610}": 5,
	"\u{1F634}": 3,
	"\u{1F624}": 2,
};

interface EnrichedData {
	titleId: string;
	runtime: number | null;
	genres: string[];
	cast: { name: string; id: number }[];
	voteAverage: number;
}

export function StatsClient() {
	const { entries, loaded } = useDiary();
	const [enrichedData, setEnrichedData] = useState<EnrichedData[]>([]);
	const [enrichLoading, setEnrichLoading] = useState(false);

	useEffect(() => {
		if (!loaded || entries.length === 0) return;

		async function fetchEnriched() {
			setEnrichLoading(true);
			try {
				const res = await fetch("/api/stats/enrich", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ titleIds: entries.map((e) => e.titleId) }),
				});
				if (res.ok) {
					const data: { entries: EnrichedData[] } = await res.json();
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

	const stats = useMemo(() => {
		if (!loaded || entries.length === 0) return null;

		const totalMovies = entries.filter((e) => e.mediaType === "movie").length;
		const totalTv = entries.filter((e) => e.mediaType === "tv").length;

		const ratingCounts = new Map<string, number>();
		for (const entry of entries) {
			ratingCounts.set(entry.rating, (ratingCounts.get(entry.rating) || 0) + 1);
		}

		const sortedDates = [
			...new Set(entries.map((e) => new Date(e.watchedAt).toISOString().split("T")[0])),
		].sort();

		let currentStreak = sortedDates.length > 1 ? 1 : 0;
		let maxStreak = sortedDates.length > 1 ? 1 : 0;
		const today = new Date().toISOString().split("T")[0];

		for (let i = 1; i < sortedDates.length; i++) {
			const prev = new Date(sortedDates[i - 1]);
			const curr = new Date(sortedDates[i]);
			const diffDays = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);

			if (diffDays === 1) {
				currentStreak++;
				maxStreak = Math.max(maxStreak, currentStreak);
			} else {
				currentStreak = 1;
			}
		}

		const lastWatchDate = sortedDates[sortedDates.length - 1];
		const isActiveStreak =
			lastWatchDate === today ||
			lastWatchDate === new Date(Date.now() - 86400000).toISOString().split("T")[0];

		const monthlyActivity = new Map<string, number>();
		for (const entry of entries) {
			const month = new Date(entry.watchedAt).toLocaleDateString("en-US", {
				month: "short",
				year: "numeric",
			});
			monthlyActivity.set(month, (monthlyActivity.get(month) || 0) + 1);
		}

		const topRated = entries
			.filter((e) => e.rating === "\u{1F929}" || e.rating === "\u{1F60D}")
			.slice(0, 5);

		return {
			total: entries.length,
			totalMovies,
			totalTv,
			ratingCounts,
			maxStreak,
			currentStreak: isActiveStreak ? currentStreak : 0,
			monthlyActivity: Array.from(monthlyActivity.entries()).slice(-6),
			topRated,
		};
	}, [entries, loaded]);

	const enhancedStats = useMemo(() => {
		if (enrichedData.length === 0) return null;

		let totalRuntime = 0;
		const genreCounts = new Map<string, number>();
		const actorCounts = new Map<string, number>();
		let criticScoreSum = 0;
		let criticScoreCount = 0;

		for (const item of enrichedData) {
			if (item.runtime) totalRuntime += item.runtime;
			for (const genre of item.genres) {
				genreCounts.set(genre, (genreCounts.get(genre) || 0) + 1);
			}
			for (const actor of item.cast) {
				actorCounts.set(actor.name, (actorCounts.get(actor.name) || 0) + 1);
			}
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

	if (!loaded) {
		return (
			<div className="mx-auto max-w-7xl px-4 py-6 md:px-8">
				<p className="text-text-muted">Loading stats...</p>
			</div>
		);
	}

	return (
		<div className="mx-auto max-w-7xl px-4 py-6 md:px-8">
			<div className="mb-8 flex items-center gap-3">
				<BarChart3 className="h-6 w-6 text-accent-gold" />
				<h1 className="font-heading text-2xl font-bold text-text-primary">Your Stats</h1>
			</div>

			{!stats ? (
				<div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
					<BarChart3 className="h-12 w-12 text-text-muted" />
					<h2 className="font-heading text-xl font-bold text-text-primary">No stats yet</h2>
					<p className="max-w-md text-text-secondary">
						Log titles in your diary to start seeing stats here.
					</p>
					<Link
						href="/search"
						className="mt-2 inline-flex items-center gap-2 rounded-lg bg-surface-raised px-4 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-border"
					>
						<Search className="h-4 w-4" />
						Find Something to Watch
					</Link>
				</div>
			) : (
				<div className="space-y-8">
					{/* Overview cards */}
					<div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
						<StatCard
							icon={<Star className="h-5 w-5 text-accent-gold" />}
							label="Total Watched"
							value={stats.total}
						/>
						<StatCard
							icon={<Film className="h-5 w-5 text-accent-red" />}
							label="Movies"
							value={stats.totalMovies}
						/>
						<StatCard
							icon={<Tv className="h-5 w-5 text-accent-teal" />}
							label="TV Shows"
							value={stats.totalTv}
						/>
						<StatCard
							icon={<Flame className="h-5 w-5 text-accent-red" />}
							label={stats.currentStreak > 0 ? "Current Streak" : "Best Streak"}
							value={`${stats.currentStreak > 0 ? stats.currentStreak : stats.maxStreak}d`}
						/>
						{enhancedStats && enhancedStats.totalRuntime > 0 && (
							<StatCard
								icon={<Clock className="h-5 w-5 text-accent-purple" />}
								label="Hours Watched"
								value={Math.round(enhancedStats.totalRuntime / 60)}
							/>
						)}
					</div>

					{/* Enhanced stats (from enrichment) */}
					{enrichLoading && <p className="text-sm text-text-muted">Loading enhanced stats...</p>}

					{enhancedStats && (
						<div className="grid gap-8 md:grid-cols-2">
							<GenreChart genreCounts={enhancedStats.genreCounts} total={enrichedData.length} />
							<TopActors actorCounts={enhancedStats.actorCounts} />
						</div>
					)}

					{enhancedStats &&
						enhancedStats.avgUserRating > 0 &&
						enhancedStats.avgCriticRating > 0 && (
							<TasteComparison
								avgUserRating={enhancedStats.avgUserRating}
								avgCriticRating={enhancedStats.avgCriticRating}
							/>
						)}

					{/* AI Year in Review */}
					{stats.total >= 5 && enhancedStats && (
						<YearReview
							totalWatched={stats.total}
							movies={stats.totalMovies}
							tvShows={stats.totalTv}
							topGenres={Array.from(enhancedStats.genreCounts.entries())
								.sort((a, b) => b[1] - a[1])
								.slice(0, 3)
								.map(([g]) => g)}
							topRated={stats.topRated.map((e) => e.title)}
							avgRating={
								enhancedStats.avgUserRating >= 8
									? "enthusiastic"
									: enhancedStats.avgUserRating >= 6
										? "moderate"
										: "critical"
							}
						/>
					)}

					{/* Rating distribution */}
					<section>
						<h2 className="mb-4 font-heading text-lg font-bold text-text-primary">
							Rating Breakdown
						</h2>
						<div className="space-y-2">
							{Object.entries(EMOJI_LABELS).map(([emoji, label]) => {
								const count = stats.ratingCounts.get(emoji) || 0;
								const percent = stats.total > 0 ? (count / stats.total) * 100 : 0;
								return (
									<div key={emoji} className="flex items-center gap-3">
										<span className="w-8 text-center text-lg">{emoji}</span>
										<span className="w-24 text-xs text-text-muted">{label}</span>
										<div className="flex-1">
											<div className="h-6 overflow-hidden rounded-full bg-surface-raised">
												<div
													className={cn(
														"flex h-full items-center rounded-full px-2 text-[10px] font-bold text-white transition-all",
														percent >= 50
															? "bg-accent-teal"
															: percent >= 25
																? "bg-accent-gold"
																: "bg-accent-purple",
													)}
													style={{ width: `${Math.max(percent, count > 0 ? 8 : 0)}%` }}
												>
													{count > 0 && count}
												</div>
											</div>
										</div>
									</div>
								);
							})}
						</div>
					</section>

					{/* Monthly activity */}
					{stats.monthlyActivity.length > 1 && (
						<section>
							<h2 className="mb-4 font-heading text-lg font-bold text-text-primary">
								Monthly Activity
							</h2>
							<div className="flex items-end gap-2">
								{(() => {
									const maxCount = Math.max(...stats.monthlyActivity.map(([, c]) => c));
									return stats.monthlyActivity.map(([month, count]) => {
										const height = maxCount > 0 ? (count / maxCount) * 120 : 0;
										return (
											<div key={month} className="flex flex-1 flex-col items-center gap-1">
												<span className="text-xs font-bold text-text-primary">{count}</span>
												<div
													className="w-full rounded-t-lg bg-accent-purple/60"
													style={{ height: `${Math.max(height, 4)}px` }}
												/>
												<span className="text-[10px] text-text-muted">{month.split(" ")[0]}</span>
											</div>
										);
									});
								})()}
							</div>
						</section>
					)}

					{/* Top rated */}
					{stats.topRated.length > 0 && (
						<section>
							<h2 className="mb-4 font-heading text-lg font-bold text-text-primary">
								Your Favorites
							</h2>
							<div className="space-y-2">
								{stats.topRated.map((entry) => (
									<Link
										key={entry.id}
										href={`/title/${entry.titleId}`}
										className="flex items-center gap-3 rounded-lg border border-border bg-surface px-4 py-2 transition-colors hover:border-border-hover"
									>
										<span className="text-lg">{entry.rating}</span>
										<span className="font-heading text-sm font-medium text-text-primary">
											{entry.title}
										</span>
										<span className="text-xs text-text-muted">{entry.year}</span>
									</Link>
								))}
							</div>
						</section>
					)}
				</div>
			)}
		</div>
	);
}

function StatCard({
	icon,
	label,
	value,
}: {
	icon: React.ReactNode;
	label: string;
	value: string | number;
}) {
	return (
		<div className="rounded-xl border border-border bg-surface p-4 text-center">
			<div className="mb-2 flex justify-center">{icon}</div>
			<p className="font-heading text-2xl font-bold text-text-primary">{value}</p>
			<p className="text-xs text-text-muted">{label}</p>
		</div>
	);
}
