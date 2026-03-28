const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface WatchPatternsProps {
	dayOfWeekCounts: number[];
	hourCounts: number[];
}

function getVerdict(peakHour: number): string {
	if (peakHour >= 21 || peakHour < 4) return "Night Owl";
	if (peakHour < 10) return "Early Bird";
	if (peakHour < 17) return "Afternoon Viewer";
	return "Evening Viewer";
}

export function WatchPatterns({ dayOfWeekCounts, hourCounts }: WatchPatternsProps) {
	const maxDay = Math.max(1, ...dayOfWeekCounts);
	const peakDayIndex = dayOfWeekCounts.indexOf(Math.max(...dayOfWeekCounts));
	const maxHour = Math.max(1, ...hourCounts);
	const peakHour = hourCounts.indexOf(Math.max(...hourCounts));
	const verdict = getVerdict(peakHour);

	return (
		<section>
			<h3 className="mb-3 font-heading text-sm font-bold uppercase tracking-wider text-text-primary">
				Watch Patterns
			</h3>
			<div className="grid gap-6 md:grid-cols-2">
				{/* Day of week */}
				<div className="rounded-2xl border border-border bg-surface p-4">
					<p className="mb-3 text-xs font-bold text-text-muted">Day of Week</p>
					<div className="space-y-2">
						{DAY_NAMES.map((day, i) => {
							const count = dayOfWeekCounts[i];
							const width = maxDay > 0 ? (count / maxDay) * 100 : 0;
							const isPeak = i === peakDayIndex && count > 0;
							return (
								<div key={day} className="flex items-center gap-3">
									<span className="w-8 text-xs text-text-muted">{day}</span>
									<div className="h-5 flex-1 overflow-hidden rounded-full bg-surface-raised">
										<div
											className={`h-full rounded-full transition-all ${
												isPeak ? "bg-accent-gold" : "bg-accent-purple/60"
											}`}
											style={{
												width: `${Math.max(width, count > 0 ? 4 : 0)}%`,
											}}
										/>
									</div>
									<span className="w-8 text-right text-xs text-text-muted">{count}</span>
								</div>
							);
						})}
					</div>
				</div>

				{/* Hour heatmap */}
				<div className="rounded-2xl border border-border bg-surface p-4">
					<p className="mb-3 text-xs font-bold text-text-muted">Time of Day</p>
					<div className="grid grid-cols-6 gap-1">
						{hourCounts.map((count, hour) => {
							const intensity = maxHour > 0 ? count / maxHour : 0;
							return (
								<div
									key={hour}
									className="flex aspect-square items-center justify-center rounded-md text-[9px] text-white/70"
									style={{
										backgroundColor: `rgba(139, 92, 246, ${Math.max(intensity, 0.08)})`,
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
					<div className="mt-3 text-center">
						<span className="inline-block rounded-full bg-accent-purple/10 px-3 py-1 text-sm font-bold text-accent-purple">
							{verdict}
						</span>
					</div>
				</div>
			</div>
		</section>
	);
}
