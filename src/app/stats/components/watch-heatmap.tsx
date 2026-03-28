import type { DiaryEntry } from "@/lib/hooks/use-diary";

interface WatchHeatmapProps {
	entries: DiaryEntry[];
}

export function WatchHeatmap({ entries }: WatchHeatmapProps) {
	const dateCounts = new Map<string, number>();
	for (const entry of entries) {
		const date = new Date(entry.watchedAt).toISOString().split("T")[0];
		dateCounts.set(date, (dateCounts.get(date) || 0) + 1);
	}

	const today = new Date();
	const weeks: { date: Date; count: number }[][] = [];
	const startDate = new Date(today);
	startDate.setDate(startDate.getDate() - 364);
	startDate.setDate(startDate.getDate() - startDate.getDay());

	let currentWeek: { date: Date; count: number }[] = [];
	const cursor = new Date(startDate);

	while (cursor <= today) {
		const dateStr = cursor.toISOString().split("T")[0];
		currentWeek.push({
			date: new Date(cursor),
			count: dateCounts.get(dateStr) || 0,
		});

		if (currentWeek.length === 7) {
			weeks.push(currentWeek);
			currentWeek = [];
		}
		cursor.setDate(cursor.getDate() + 1);
	}
	if (currentWeek.length > 0) weeks.push(currentWeek);

	const maxCount = Math.max(1, ...Array.from(dateCounts.values()));

	function getColor(count: number): string {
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
		const firstDay = weeks[w][0];
		const month = firstDay.date.getMonth();
		if (month !== lastMonth) {
			months.push({
				label: firstDay.date.toLocaleDateString("en-US", {
					month: "short",
				}),
				col: w,
			});
			lastMonth = month;
		}
	}

	return (
		<div className="overflow-x-auto">
			<div className="mb-1 flex" style={{ paddingLeft: "28px" }}>
				{months.map((m) => (
					<span
						key={`${m.label}-${m.col}`}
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
					{["", "Mon", "", "Wed", "", "Fri", ""].map((day, i) => (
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
								style={{ backgroundColor: getColor(day.count) }}
								title={`${day.date.toLocaleDateString()}: ${day.count} watched`}
							/>
						))}
					</div>
				))}
			</div>
			<div className="mt-2 flex items-center gap-1 text-[10px] text-text-muted">
				<span>Less</span>
				{[0, 0.25, 0.5, 0.75, 1].map((intensity) => (
					<div
						key={intensity}
						className="h-[10px] w-[10px] rounded-[2px]"
						style={{
							backgroundColor:
								intensity === 0
									? "var(--color-surface-raised)"
									: `rgba(139, 92, 246, ${intensity})`,
						}}
					/>
				))}
				<span>More</span>
			</div>
		</div>
	);
}
