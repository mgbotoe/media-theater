import type { DiaryEntry } from "@/lib/hooks/use-diary";

interface YearHeatmapProps {
	entries: DiaryEntry[];
	year: number;
}

export function YearHeatmap({ entries, year }: YearHeatmapProps) {
	const dateCounts = new Map<string, number>();
	for (const entry of entries) {
		const date = new Date(entry.watchedAt).toISOString().split("T")[0];
		dateCounts.set(date, (dateCounts.get(date) || 0) + 1);
	}

	const startDate = new Date(year, 0, 1);
	const endDate = new Date(year, 11, 31);

	// Pad to start on Sunday
	const firstDay = startDate.getDay();
	const gridStart = new Date(startDate);
	gridStart.setDate(gridStart.getDate() - firstDay);

	const weeks: { date: Date; count: number; inYear: boolean }[][] = [];
	let currentWeek: { date: Date; count: number; inYear: boolean }[] = [];
	const cursor = new Date(gridStart);

	while (cursor <= endDate || currentWeek.length > 0) {
		const dateStr = cursor.toISOString().split("T")[0];
		const inYear = cursor >= startDate && cursor <= endDate;
		currentWeek.push({
			date: new Date(cursor),
			count: inYear ? dateCounts.get(dateStr) || 0 : 0,
			inYear,
		});

		if (currentWeek.length === 7) {
			weeks.push(currentWeek);
			currentWeek = [];
			if (cursor > endDate) break;
		}
		cursor.setDate(cursor.getDate() + 1);
	}

	const maxCount = Math.max(1, ...Array.from(dateCounts.values()));

	function getColor(count: number, inYear: boolean): string {
		if (!inYear) return "transparent";
		if (count === 0) return "var(--color-surface-raised)";
		const intensity = Math.min(count / maxCount, 1);
		if (intensity <= 0.25) return "rgba(139, 92, 246, 0.3)";
		if (intensity <= 0.5) return "rgba(139, 92, 246, 0.5)";
		if (intensity <= 0.75) return "rgba(139, 92, 246, 0.75)";
		return "rgba(139, 92, 246, 1)";
	}

	const months: { label: string; col: number }[] = [];
	let lastMonth = -1;
	for (let w = 0; w < weeks.length; w++) {
		for (const day of weeks[w]) {
			if (!day.inYear) continue;
			const month = day.date.getMonth();
			if (month !== lastMonth) {
				months.push({
					label: day.date.toLocaleDateString("en-US", { month: "short" }),
					col: w,
				});
				lastMonth = month;
				break;
			}
		}
	}

	return (
		<section>
			<h3 className="mb-3 font-heading text-sm font-bold uppercase tracking-wider text-text-primary">
				Watching Heatmap
			</h3>
			<div className="overflow-x-auto rounded-2xl border border-border bg-surface p-4">
				<div className="mb-1 flex" style={{ paddingLeft: "28px" }}>
					{months.map((m, i) => (
						<span
							key={`${m.label}-${i}`}
							className="text-[10px] text-text-muted"
							style={{
								position: "relative",
								left: `${m.col * 14}px`,
								marginRight: "-20px",
							}}
						>
							{m.label}
						</span>
					))}
				</div>
				<div className="flex gap-[2px]">
					<div className="flex flex-col gap-[2px] pr-1">
						{["", "M", "", "W", "", "F", ""].map((day, i) => (
							<span
								key={`${day}-${i}`}
								className="flex h-[12px] items-center text-[9px] text-text-muted"
							>
								{day}
							</span>
						))}
					</div>
					{weeks.map((week, wi) => (
						<div key={wi} className="flex flex-col gap-[2px]">
							{week.map((day, di) => (
								<div
									key={di}
									className="h-[12px] w-[12px] rounded-[2px]"
									style={{
										backgroundColor: getColor(day.count, day.inYear),
									}}
									title={day.inYear ? `${day.date.toLocaleDateString()}: ${day.count} watched` : ""}
								/>
							))}
						</div>
					))}
				</div>
			</div>
		</section>
	);
}
