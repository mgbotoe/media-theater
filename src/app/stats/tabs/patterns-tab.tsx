import type { DiaryEntry } from "@/lib/hooks/use-diary";
import { WatchHeatmap } from "../components/watch-heatmap";

interface PatternsTabProps {
	entries: DiaryEntry[];
}

export function PatternsTab({ entries }: PatternsTabProps) {
	const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
	const dayCounts = new Array<number>(7).fill(0);
	const hourCounts = new Array<number>(24).fill(0);
	const monthCounts = new Map<string, number>();

	for (const entry of entries) {
		const date = new Date(entry.watchedAt);
		dayCounts[date.getDay()]++;
		hourCounts[date.getHours()]++;
		const month = date.toLocaleDateString("en-US", {
			month: "short",
			year: "numeric",
		});
		monthCounts.set(month, (monthCounts.get(month) || 0) + 1);
	}

	const peakDayIndex = dayCounts.indexOf(Math.max(...dayCounts));
	const peakHour = hourCounts.indexOf(Math.max(...hourCounts));
	const peakDayName = dayNames[peakDayIndex];
	const peakTimeLabel =
		peakHour < 12
			? `${peakHour === 0 ? 12 : peakHour} AM`
			: `${peakHour === 12 ? 12 : peakHour - 12} PM`;

	// Binge streaks
	const dateCounts = new Map<string, number>();
	for (const entry of entries) {
		const d = new Date(entry.watchedAt).toISOString().split("T")[0];
		dateCounts.set(d, (dateCounts.get(d) || 0) + 1);
	}
	const sortedDates = [...dateCounts.keys()].sort();
	let maxStreak = 0;
	let currentStreak = sortedDates.length > 0 ? 1 : 0;
	for (let i = 1; i < sortedDates.length; i++) {
		const prev = new Date(sortedDates[i - 1]);
		const curr = new Date(sortedDates[i]);
		const diff = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);
		if (diff === 1) {
			currentStreak++;
			maxStreak = Math.max(maxStreak, currentStreak);
		} else {
			currentStreak = 1;
		}
	}
	maxStreak = Math.max(maxStreak, currentStreak);

	// Average per active day
	const activeDays = dateCounts.size;
	const avgPerDay = activeDays > 0 ? (entries.length / activeDays).toFixed(1) : "0";

	// Monthly trends (last 6 months)
	const monthlyActivity = Array.from(monthCounts.entries()).slice(-6);
	const maxMonthly = Math.max(1, ...monthlyActivity.map(([, c]) => c));

	return (
		<div className="space-y-8">
			<section>
				<h2 className="mb-4 font-heading text-lg font-bold text-text-primary">Watch Heatmap</h2>
				<div className="rounded-xl border border-border bg-surface p-4">
					<WatchHeatmap entries={entries} />
				</div>
			</section>

			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
				<div className="rounded-xl border border-border bg-surface p-4 text-center">
					<p className="font-heading text-2xl font-bold text-accent-purple">{peakDayName}</p>
					<p className="text-xs text-text-muted">Peak Watch Day</p>
				</div>
				<div className="rounded-xl border border-border bg-surface p-4 text-center">
					<p className="font-heading text-2xl font-bold text-accent-teal">{peakTimeLabel}</p>
					<p className="text-xs text-text-muted">Peak Watch Time</p>
				</div>
				<div className="rounded-xl border border-border bg-surface p-4 text-center">
					<p className="font-heading text-2xl font-bold text-accent-gold">{maxStreak}d</p>
					<p className="text-xs text-text-muted">Longest Streak</p>
				</div>
				<div className="rounded-xl border border-border bg-surface p-4 text-center">
					<p className="font-heading text-2xl font-bold text-accent-red">{avgPerDay}</p>
					<p className="text-xs text-text-muted">Avg per Active Day</p>
				</div>
			</div>

			{monthlyActivity.length > 1 && (
				<section>
					<h2 className="mb-4 font-heading text-lg font-bold text-text-primary">Monthly Trends</h2>
					<div className="flex items-end gap-2">
						{monthlyActivity.map(([month, count]) => {
							const height = (count / maxMonthly) * 120;
							return (
								<div key={month} className="flex flex-1 flex-col items-center gap-1">
									<span className="text-xs font-bold text-text-primary">{count}</span>
									<div
										className="w-full rounded-t-lg bg-accent-purple/60"
										style={{
											height: `${Math.max(height, 4)}px`,
										}}
									/>
									<span className="text-[10px] text-text-muted">{month.split(" ")[0]}</span>
								</div>
							);
						})}
					</div>
				</section>
			)}
		</div>
	);
}
