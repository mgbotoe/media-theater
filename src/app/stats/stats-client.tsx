"use client";

import { BarChart3, Film, Flame, Search, Star, Tv } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { useDiary } from "@/lib/hooks/use-diary";
import { cn } from "@/lib/utils";

const EMOJI_LABELS: Record<string, string> = {
	"🤩": "Masterpiece",
	"😍": "Loved it",
	"😊": "Enjoyed it",
	"😐": "It was okay",
	"😴": "Boring",
	"😤": "Disliked it",
};

export function StatsClient() {
	const { entries, loaded } = useDiary();

	const stats = useMemo(() => {
		if (!loaded || entries.length === 0) return null;

		const totalMovies = entries.filter((e) => e.mediaType === "movie").length;
		const totalTv = entries.filter((e) => e.mediaType === "tv").length;

		// Rating distribution
		const ratingCounts = new Map<string, number>();
		for (const entry of entries) {
			ratingCounts.set(entry.rating, (ratingCounts.get(entry.rating) || 0) + 1);
		}

		// Watch streak (consecutive days)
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

		// Is the user on a streak right now?
		const lastWatchDate = sortedDates[sortedDates.length - 1];
		const isActiveStreak =
			lastWatchDate === today ||
			lastWatchDate === new Date(Date.now() - 86400000).toISOString().split("T")[0];

		// Monthly activity
		const monthlyActivity = new Map<string, number>();
		for (const entry of entries) {
			const month = new Date(entry.watchedAt).toLocaleDateString("en-US", {
				month: "short",
				year: "numeric",
			});
			monthlyActivity.set(month, (monthlyActivity.get(month) || 0) + 1);
		}

		// Top-rated titles
		const topRated = entries.filter((e) => e.rating === "🤩" || e.rating === "😍").slice(0, 5);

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
					<div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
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
					</div>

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
