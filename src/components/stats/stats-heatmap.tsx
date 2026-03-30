"use client";

import { useMemo, useState } from "react";
import { AnimateIn } from "@/components/ui/animate-in";
import { SectionLabel } from "./shared";

interface StatsHeatmapProps {
	/** Diary entries with watchedAt dates */
	entries: { watchedAt: string }[];
	accent?: string;
}

/** Build a map of YYYY-MM-DD → watch count */
function buildDayCounts(entries: { watchedAt: string }[]): Map<string, number> {
	const counts = new Map<string, number>();
	for (const e of entries) {
		if (!e.watchedAt) continue;
		const day = e.watchedAt.slice(0, 10); // YYYY-MM-DD
		counts.set(day, (counts.get(day) || 0) + 1);
	}
	return counts;
}

/** Get intensity level (0-3) from count */
function getIntensity(count: number): number {
	if (count === 0) return 0;
	if (count === 1) return 1;
	if (count <= 3) return 2;
	return 3;
}

const MONTH_LABELS = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
];

export function StatsHeatmap({ entries, accent = "var(--accent-purple)" }: StatsHeatmapProps) {
	const [hoveredDay, setHoveredDay] = useState<{ date: string; count: number } | null>(null);

	const { weeks, monthPositions, totalDays } = useMemo(() => {
		if (entries.length === 0) return { weeks: [], monthPositions: [], totalDays: 0 };

		// Build 52 weeks ending today
		const today = new Date();
		const startDate = new Date(today);
		startDate.setDate(startDate.getDate() - 364); // 52 weeks back
		// Align to Sunday
		startDate.setDate(startDate.getDate() - startDate.getDay());

		const dayCounts = buildDayCounts(entries);
		const result: { date: string; count: number; dayOfWeek: number }[][] = [];
		const months: { label: string; weekIdx: number }[] = [];
		let currentWeek: { date: string; count: number; dayOfWeek: number }[] = [];
		let lastMonth = -1;

		const cursor = new Date(startDate);
		let weekIdx = 0;

		while (cursor <= today) {
			const dateStr = cursor.toISOString().slice(0, 10);
			const month = cursor.getMonth();

			if (month !== lastMonth) {
				months.push({ label: MONTH_LABELS[month], weekIdx });
				lastMonth = month;
			}

			currentWeek.push({
				date: dateStr,
				count: dayCounts.get(dateStr) || 0,
				dayOfWeek: cursor.getDay(),
			});

			if (cursor.getDay() === 6 || cursor.getTime() === today.getTime()) {
				result.push(currentWeek);
				currentWeek = [];
				weekIdx++;
			}

			cursor.setDate(cursor.getDate() + 1);
		}

		if (currentWeek.length > 0) {
			result.push(currentWeek);
		}

		return {
			weeks: result,
			monthPositions: months,
			totalDays: [...dayCounts.values()].filter((c) => c > 0).length,
		};
	}, [entries]);

	if (entries.length === 0) return null;

	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-10 md:pt-16 md:px-12">
				<SectionLabel label="Your Year at a Glance" color={accent} />
				<div className="mt-2 flex items-center justify-between">
					<h2 className="font-heading text-3xl font-bold text-text-primary md:text-4xl">
						365 Days of Cinema
					</h2>
					{hoveredDay ? (
						<p className="text-sm text-text-secondary">
							<span className="font-bold" style={{ color: accent }}>
								{new Date(hoveredDay.date).toLocaleDateString("en-US", {
									month: "short",
									day: "numeric",
								})}
							</span>
							{" · "}
							{hoveredDay.count} {hoveredDay.count === 1 ? "title" : "titles"}
						</p>
					) : (
						<p className="text-sm text-text-muted">{totalDays} active days</p>
					)}
				</div>

				{/* Month labels */}
				<div className="mt-6 overflow-x-auto">
					<div className="min-w-[700px]">
						<div className="mb-1 flex" style={{ paddingLeft: 0 }}>
							{monthPositions.map((m, i) => {
								const nextPos = monthPositions[i + 1]?.weekIdx ?? weeks.length;
								const span = nextPos - m.weekIdx;
								return (
									<span
										key={`${m.label}-${m.weekIdx}`}
										className="text-[10px] text-text-muted"
										style={{ width: `${(span / weeks.length) * 100}%` }}
									>
										{span >= 3 ? m.label : ""}
									</span>
								);
							})}
						</div>

						{/* Heatmap grid */}
						<div className="flex gap-[3px]">
							{weeks.map((week, wi) => (
								<div key={wi} className="flex flex-1 flex-col gap-[3px]">
									{Array.from({ length: 7 }, (_, dayIdx) => {
										const day = week.find((d) => d.dayOfWeek === dayIdx);
										if (!day) {
											return <div key={dayIdx} className="aspect-square rounded-sm" />;
										}
										const intensity = getIntensity(day.count);
										return (
											// biome-ignore lint/a11y/noStaticElementInteractions: decorative hover on data cell
											<div
												key={dayIdx}
												className="aspect-square cursor-default rounded-sm transition-all duration-150"
												style={{
													backgroundColor:
														intensity === 0
															? "rgba(255,255,255,0.04)"
															: intensity === 1
																? `color-mix(in srgb, ${accent} 25%, transparent)`
																: intensity === 2
																	? `color-mix(in srgb, ${accent} 55%, transparent)`
																	: accent,
													transform: hoveredDay?.date === day.date ? "scale(1.4)" : undefined,
													zIndex: hoveredDay?.date === day.date ? 10 : undefined,
												}}
												onMouseEnter={() => setHoveredDay({ date: day.date, count: day.count })}
												onMouseLeave={() => setHoveredDay(null)}
											/>
										);
									})}
								</div>
							))}
						</div>

						{/* Legend */}
						<div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-text-muted">
							<span>Less</span>
							{[0, 1, 2, 3].map((level) => (
								<div
									key={level}
									className="h-3 w-3 rounded-sm"
									style={{
										backgroundColor:
											level === 0
												? "rgba(255,255,255,0.04)"
												: level === 1
													? `color-mix(in srgb, ${accent} 25%, transparent)`
													: level === 2
														? `color-mix(in srgb, ${accent} 55%, transparent)`
														: accent,
									}}
								/>
							))}
							<span>More</span>
						</div>
					</div>
				</div>
			</section>
		</AnimateIn>
	);
}
