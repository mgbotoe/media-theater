"use client";

import { Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import type { EnrichedDiaryEntry } from "@/app/api/stats/enrich/route";
import { Button } from "@/components/ui/button";
import type { AiYearReview } from "@/lib/ai";
import type { DiaryEntry } from "@/lib/hooks/use-diary";
import { EMOJI_SCORES } from "@/lib/ratings";
import { WatchHeatmap } from "../components/watch-heatmap";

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
	const [review, setReview] = useState<AiYearReview | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const yearEntries = useMemo(
		() => entries.filter((e) => new Date(e.watchedAt).getFullYear() === selectedYear),
		[entries, selectedYear],
	);

	const yearStats = useMemo(() => {
		const movies = yearEntries.filter((e) => e.mediaType === "movie").length;
		const tv = yearEntries.filter((e) => e.mediaType === "tv").length;

		const yearTitleIds = new Set(yearEntries.map((e) => e.titleId));
		const yearEnriched = enrichedData.filter((e) => yearTitleIds.has(e.titleId));

		let totalRuntime = 0;
		const genreCounts = new Map<string, number>();
		const actorCounts = new Map<string, number>();
		for (const item of yearEnriched) {
			if (item.runtime) totalRuntime += item.runtime;
			for (const g of item.genres) genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
			for (const a of item.cast) actorCounts.set(a.name, (actorCounts.get(a.name) || 0) + 1);
		}

		const topGenres = [...genreCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
		const topActors = [...actorCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
		const topRated = yearEntries
			.filter((e) => e.rating === "\u{1F929}" || e.rating === "\u{1F60D}")
			.slice(0, 5);

		// Longest streak within year
		const dateCounts = new Map<string, number>();
		for (const e of yearEntries) {
			const d = new Date(e.watchedAt).toISOString().split("T")[0];
			dateCounts.set(d, (dateCounts.get(d) || 0) + 1);
		}
		const sorted = [...dateCounts.keys()].sort();
		let maxStreak = sorted.length > 0 ? 1 : 0;
		let streak = 1;
		for (let i = 1; i < sorted.length; i++) {
			const diff = (new Date(sorted[i]).getTime() - new Date(sorted[i - 1]).getTime()) / 86400000;
			if (diff === 1) {
				streak++;
				maxStreak = Math.max(maxStreak, streak);
			} else {
				streak = 1;
			}
		}

		// Most rewatched
		const titleCounts = new Map<string, { title: string; count: number }>();
		for (const e of yearEntries) {
			const existing = titleCounts.get(e.titleId);
			if (existing) {
				existing.count++;
			} else {
				titleCounts.set(e.titleId, { title: e.title, count: 1 });
			}
		}
		const mostRewatched = [...titleCounts.values()]
			.filter((t) => t.count > 1)
			.sort((a, b) => b.count - a.count)[0];

		const dayOfWeekCounts = new Array<number>(7).fill(0);
		const hourCounts = new Array<number>(24).fill(0);
		for (const e of yearEntries) {
			const d = new Date(e.watchedAt);
			dayOfWeekCounts[d.getDay()]++;
			hourCounts[d.getHours()]++;
		}
		const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
		const peakDay = dayNames[dayOfWeekCounts.indexOf(Math.max(...dayOfWeekCounts))];
		const peakHour = hourCounts.indexOf(Math.max(...hourCounts));
		const timeOfDay =
			peakHour < 6
				? "Late Night"
				: peakHour < 12
					? "Morning"
					: peakHour < 17
						? "Afternoon"
						: peakHour < 21
							? "Evening"
							: "Night";

		return {
			total: yearEntries.length,
			movies,
			tv,
			hours: Math.round(totalRuntime / 60),
			topGenres,
			topActors,
			topRated,
			maxStreak,
			mostRewatched,
			peakDay,
			timeOfDay,
		};
	}, [yearEntries, enrichedData]);

	async function generateReview() {
		setLoading(true);
		setError(null);
		try {
			const avgRating =
				yearEntries.reduce((sum, e) => sum + (EMOJI_SCORES[e.rating] ?? 5), 0) /
				(yearEntries.length || 1);

			const res = await fetch("/api/ai/year-review", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					totalWatched: yearStats.total,
					movies: yearStats.movies,
					tvShows: yearStats.tv,
					topGenres: yearStats.topGenres.map(([g]) => g),
					topRated: yearStats.topRated.map((e) => e.title),
					avgRating: avgRating >= 8 ? "enthusiastic" : avgRating >= 6 ? "moderate" : "critical",
				}),
			});
			if (!res.ok) {
				setError("Failed to generate review.");
				return;
			}
			const data: AiYearReview = await res.json();
			setReview(data);
		} catch {
			setError("Something went wrong.");
		} finally {
			setLoading(false);
		}
	}

	if (entries.length < 5) {
		return (
			<div className="flex min-h-[30vh] items-center justify-center">
				<p className="text-text-muted">Watch at least 5 titles to unlock Year in Review.</p>
			</div>
		);
	}

	const maxGenreCount = yearStats.topGenres[0]?.[1] ?? 1;

	return (
		<div className="space-y-8">
			<div className="flex items-center gap-4">
				<h2 className="font-heading text-lg font-bold text-text-primary">Year in Review</h2>
				<select
					value={selectedYear}
					onChange={(e) => {
						setSelectedYear(Number(e.target.value));
						setReview(null);
					}}
					className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-text-primary"
				>
					{years.map((y) => (
						<option key={y} value={y}>
							{y}
						</option>
					))}
				</select>
			</div>

			<div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
				<div className="rounded-xl border border-border bg-surface p-4 text-center">
					<p className="font-heading text-3xl font-bold text-accent-purple">{yearStats.movies}</p>
					<p className="text-xs text-text-muted">Movies</p>
				</div>
				<div className="rounded-xl border border-border bg-surface p-4 text-center">
					<p className="font-heading text-3xl font-bold text-accent-teal">{yearStats.tv}</p>
					<p className="text-xs text-text-muted">Episodes</p>
				</div>
				<div className="rounded-xl border border-border bg-surface p-4 text-center">
					<p className="font-heading text-3xl font-bold text-accent-gold">{yearStats.hours}h</p>
					<p className="text-xs text-text-muted">Hours Spent</p>
				</div>
				<div className="rounded-xl border border-border bg-surface p-4 text-center">
					<p className="font-heading text-3xl font-bold text-accent-red">{yearStats.maxStreak}d</p>
					<p className="text-xs text-text-muted">Longest Streak</p>
				</div>
			</div>

			<section>
				<h3 className="mb-3 font-heading text-sm font-bold text-text-primary">Heatmap</h3>
				<div className="rounded-xl border border-border bg-surface p-4">
					<WatchHeatmap entries={yearEntries} />
				</div>
			</section>

			{yearStats.topGenres.length > 0 && (
				<section>
					<h3 className="mb-3 font-heading text-sm font-bold text-text-primary">Top Genres</h3>
					<div className="space-y-2">
						{yearStats.topGenres.map(([genre, count]) => (
							<div key={genre} className="flex items-center gap-3">
								<span className="w-28 truncate text-sm text-text-secondary">{genre}</span>
								<div className="flex-1">
									<div className="h-5 overflow-hidden rounded-full bg-surface-raised">
										<div
											className="h-full rounded-full bg-accent-purple/60"
											style={{
												width: `${(count / maxGenreCount) * 100}%`,
											}}
										/>
									</div>
								</div>
								<span className="text-xs text-text-muted">{count}</span>
							</div>
						))}
					</div>
				</section>
			)}

			<div className="grid gap-4 sm:grid-cols-3">
				<div className="rounded-xl border border-border bg-surface p-4 text-center">
					<p className="text-sm text-text-muted">Peak Day</p>
					<p className="font-heading text-lg font-bold text-text-primary">{yearStats.peakDay}</p>
				</div>
				<div className="rounded-xl border border-border bg-surface p-4 text-center">
					<p className="text-sm text-text-muted">Time of Day</p>
					<p className="font-heading text-lg font-bold text-text-primary">{yearStats.timeOfDay}</p>
				</div>
				{yearStats.mostRewatched && (
					<div className="rounded-xl border border-border bg-surface p-4 text-center">
						<p className="text-sm text-text-muted">Most Rewatched</p>
						<p className="truncate font-heading text-lg font-bold text-text-primary">
							{yearStats.mostRewatched.title}
						</p>
						<p className="text-xs text-text-muted">{yearStats.mostRewatched.count}x</p>
					</div>
				)}
			</div>

			{/* AI Review */}
			{!review ? (
				<div className="rounded-xl border border-border bg-surface p-6 text-center">
					<Sparkles className="mx-auto mb-3 h-8 w-8 text-accent-gold" />
					<p className="mb-4 text-sm text-text-secondary">
						Let AI create your personalized {selectedYear} review.
					</p>
					<Button onClick={generateReview} disabled={loading}>
						{loading ? "Generating..." : `Generate ${selectedYear} Review`}
					</Button>
					{error && <p className="mt-3 text-xs text-accent-red">{error}</p>}
				</div>
			) : (
				<div className="space-y-4 rounded-xl border border-border bg-surface p-6">
					<div className="text-center">
						<span className="inline-block rounded-full bg-accent-gold/10 px-4 py-1 text-sm font-bold text-accent-gold">
							{review.personality_type}
						</span>
					</div>
					<p className="leading-relaxed text-text-secondary">{review.narrative}</p>
					{review.fun_facts.length > 0 && (
						<div>
							<h3 className="mb-2 text-sm font-bold text-text-primary">Fun Facts</h3>
							<ul className="space-y-1">
								{review.fun_facts.map((fact) => (
									<li key={fact} className="flex items-start gap-2 text-sm text-text-secondary">
										<Sparkles className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-accent-gold" />
										{fact}
									</li>
								))}
							</ul>
						</div>
					)}
				</div>
			)}
		</div>
	);
}
