import type { DiaryEntry } from "@/lib/hooks/use-diary";
import { WatchHeatmap } from "../components/watch-heatmap";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface PatternsTabProps {
	entries: DiaryEntry[];
}

function getTimeVerdict(peakHour: number): string {
	if (peakHour >= 21 || peakHour < 4) return "Night Owl";
	if (peakHour < 10) return "Early Bird";
	if (peakHour < 17) return "Afternoon Viewer";
	return "Evening Viewer";
}

export function PatternsTab({ entries }: PatternsTabProps) {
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

	const maxDay = Math.max(1, ...dayCounts);
	const peakDayIndex = dayCounts.indexOf(Math.max(...dayCounts));
	const maxHour = Math.max(1, ...hourCounts);
	const peakHour = hourCounts.indexOf(Math.max(...hourCounts));
	const verdict = getTimeVerdict(peakHour);

	// Streaks
	const dateCounts = new Map<string, number>();
	for (const entry of entries) {
		const d = new Date(entry.watchedAt).toISOString().split("T")[0];
		dateCounts.set(d, (dateCounts.get(d) || 0) + 1);
	}
	const sortedDates = [...dateCounts.keys()].sort();
	let maxStreak = sortedDates.length > 0 ? 1 : 0;
	let streak = 1;
	for (let i = 1; i < sortedDates.length; i++) {
		const diff =
			(new Date(sortedDates[i]).getTime() - new Date(sortedDates[i - 1]).getTime()) / 86400000;
		if (diff === 1) {
			streak++;
			maxStreak = Math.max(maxStreak, streak);
		} else {
			streak = 1;
		}
	}
	maxStreak = Math.max(maxStreak, streak);

	const activeDays = dateCounts.size;
	const avgPerDay = activeDays > 0 ? (entries.length / activeDays).toFixed(1) : "0";

	// Monthly trends (last 12 months)
	const monthlyActivity = Array.from(monthCounts.entries()).slice(-12);
	const maxMonthly = Math.max(1, ...monthlyActivity.map(([, c]) => c));

	// Best single day
	let bestDayCount = 0;
	let bestDayDate = "";
	for (const [date, count] of dateCounts) {
		if (count > bestDayCount) {
			bestDayCount = count;
			bestDayDate = date;
		}
	}

	return (
		<div className="space-y-16">
			{/* Headline stats — typography only, no cards */}
			<div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
				<div>
					<p className="font-heading text-4xl font-bold text-accent-purple">
						{DAY_NAMES[peakDayIndex]}
					</p>
					<p className="text-sm font-light text-text-muted">Peak watch day</p>
				</div>
				<div>
					<p className="font-heading text-4xl font-bold text-accent-teal">{verdict}</p>
					<p className="text-sm font-light text-text-muted">Your viewing style</p>
				</div>
				<div>
					<p className="font-heading text-4xl font-bold text-accent-gold">{maxStreak}d</p>
					<p className="text-sm font-light text-text-muted">Longest streak</p>
				</div>
				<div>
					<p className="font-heading text-4xl font-bold text-accent-red">{avgPerDay}</p>
					<p className="text-sm font-light text-text-muted">Avg per active day</p>
				</div>
			</div>

			{/* Heatmap — full width, no card wrapper */}
			<section>
				<h2 className="mb-1 font-heading text-2xl font-bold text-text-primary">Activity</h2>
				<p className="mb-6 text-sm font-light text-text-muted">
					Your watching heatmap across the last year
				</p>
				<WatchHeatmap entries={entries} />
			</section>

			{/* Day of week + Hour of day — side by side, editorial */}
			<div className="grid gap-12 md:grid-cols-2">
				{/* Day of week bars */}
				<section>
					<h2 className="mb-1 font-heading text-2xl font-bold text-text-primary">Day of Week</h2>
					<p className="mb-6 text-sm font-light text-text-muted">When you watch during the week</p>
					<div className="space-y-3">
						{DAY_NAMES.map((day, i) => {
							const count = dayCounts[i];
							const width = (count / maxDay) * 100;
							const isPeak = i === peakDayIndex && count > 0;
							return (
								<div key={day} className="flex items-center gap-3">
									<span className="w-8 text-sm font-light text-text-muted">{day}</span>
									<div className="h-4 flex-1 overflow-hidden rounded-full bg-surface-raised">
										<div
											className="h-full rounded-full transition-all"
											style={{
												width: `${Math.max(width, count > 0 ? 3 : 0)}%`,
												background: isPeak
													? "linear-gradient(90deg, #F59E0B, #EF4444)"
													: "rgba(139, 92, 246, 0.4)",
											}}
										/>
									</div>
									<span className="w-10 text-right text-xs text-text-muted">{count}</span>
								</div>
							);
						})}
					</div>
				</section>

				{/* Hour of day heatmap */}
				<section>
					<h2 className="mb-1 font-heading text-2xl font-bold text-text-primary">Time of Day</h2>
					<p className="mb-6 text-sm font-light text-text-muted">When you hit play</p>
					<div className="grid grid-cols-6 gap-1.5">
						{hourCounts.map((count, hour) => {
							const intensity = maxHour > 0 ? count / maxHour : 0;
							const isPeak = hour === peakHour && count > 0;
							return (
								<div
									key={hour}
									className="flex aspect-square items-center justify-center rounded-lg text-[10px]"
									style={{
										backgroundColor: isPeak
											? "rgba(245, 158, 11, 0.8)"
											: `rgba(139, 92, 246, ${Math.max(intensity, 0.06)})`,
										color: intensity > 0.3 ? "rgba(255,255,255,0.8)" : "rgba(255,255,255,0.3)",
									}}
									title={`${hour}:00 — ${count} plays`}
								>
									{count > 0 ? count : ""}
								</div>
							);
						})}
					</div>
					<div className="mt-2 flex justify-between text-[10px] text-text-muted">
						<span>12am</span>
						<span>6am</span>
						<span>12pm</span>
						<span>6pm</span>
					</div>
				</section>
			</div>

			{/* Monthly trends — clean bars */}
			{monthlyActivity.length > 1 && (
				<section>
					<h2 className="mb-1 font-heading text-2xl font-bold text-text-primary">Monthly Trends</h2>
					<p className="mb-6 text-sm font-light text-text-muted">
						How your watching ebbs and flows
					</p>
					<div className="flex items-end gap-1">
						{monthlyActivity.map(([month, count]) => {
							const height = (count / maxMonthly) * 140;
							const isPeak = count === maxMonthly;
							return (
								<div key={month} className="flex flex-1 flex-col items-center gap-1">
									{count > 0 && (
										<span className="text-[10px] font-bold text-text-muted">{count}</span>
									)}
									<div
										className="w-full rounded-t-md transition-all"
										style={{
											height: `${Math.max(height, 2)}px`,
											background: isPeak
												? "linear-gradient(180deg, #F59E0B, #EF4444)"
												: "rgba(139, 92, 246, 0.35)",
										}}
									/>
									<span className="text-[9px] text-text-muted">{month.split(" ")[0]}</span>
								</div>
							);
						})}
					</div>
				</section>
			)}

			{/* Best single day callout */}
			{bestDayCount > 1 && (
				<section className="border-t border-border/20 pt-8">
					<p className="text-sm font-light text-text-muted">
						Your most intense day was{" "}
						<span className="font-bold text-accent-gold">
							{new Date(`${bestDayDate}T12:00:00`).toLocaleDateString("en-US", {
								month: "long",
								day: "numeric",
								year: "numeric",
							})}
						</span>{" "}
						with{" "}
						<span className="font-heading text-2xl font-bold text-accent-gold">{bestDayCount}</span>{" "}
						titles watched.
					</p>
				</section>
			)}
		</div>
	);
}
