import Image from "next/image";
import Link from "next/link";
import { useMemo } from "react";
import type { EnrichedDiaryEntry } from "@/app/api/stats/enrich/route";
import { tmdbPosterUrl } from "@/lib/constants";
import type { DiaryEntry } from "@/lib/hooks/use-diary";

interface MediaSectionProps {
	label: string;
	accentColor: string;
	entries: DiaryEntry[];
	enrichedMap: Map<string, EnrichedDiaryEntry>;
	year: number;
}

export function MediaSection({
	label,
	accentColor,
	entries,
	enrichedMap,
	year,
}: MediaSectionProps) {
	const data = useMemo(() => {
		let totalMinutes = 0;
		const titleCounts = new Map<string, { entry: DiaryEntry; count: number; minutes: number }>();

		for (const e of entries) {
			const enriched = enrichedMap.get(e.titleId);
			const runtime = enriched?.runtime ?? 0;
			totalMinutes += runtime;

			const existing = titleCounts.get(e.titleId);
			if (existing) {
				existing.count++;
				existing.minutes += runtime;
			} else {
				titleCounts.set(e.titleId, {
					entry: e,
					count: 1,
					minutes: runtime,
				});
			}
		}

		const totalHours = Math.round(totalMinutes / 60);
		const monthsElapsed = Math.min(
			12,
			new Date().getFullYear() === year ? new Date().getMonth() + 1 : 12,
		);
		const weeksElapsed = Math.round(monthsElapsed * 4.33);
		const daysElapsed = monthsElapsed * 30;

		const top10 = [...titleCounts.values()].sort((a, b) => b.count - a.count).slice(0, 10);

		// Charts
		const monthlyPlays = new Array<number>(12).fill(0);
		const dayOfWeekCounts = new Array<number>(7).fill(0);
		const hourCounts = new Array<number>(24).fill(0);

		for (const e of entries) {
			const d = new Date(e.watchedAt);
			monthlyPlays[d.getMonth()]++;
			dayOfWeekCounts[d.getDay()]++;
			hourCounts[d.getHours()]++;
		}

		// Genres
		const genreCounts = new Map<string, number>();
		for (const [titleId] of titleCounts) {
			const enriched = enrichedMap.get(titleId);
			if (enriched) {
				for (const g of enriched.genres) genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1);
			}
		}
		const genres = [...genreCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
		const totalGenreCount = genres.reduce((sum, [, c]) => sum + c, 0);

		return {
			totalHours,
			hoursPerMonth: (totalHours / monthsElapsed).toFixed(1),
			hoursPerWeek: (totalHours / weeksElapsed).toFixed(1),
			hoursPerDay: (totalHours / daysElapsed).toFixed(1),
			totalPlays: entries.length,
			playsPerMonth: (entries.length / monthsElapsed).toFixed(1),
			playsPerWeek: (entries.length / weeksElapsed).toFixed(1),
			playsPerDay: (entries.length / daysElapsed).toFixed(1),
			top10,
			monthlyPlays,
			dayOfWeekCounts,
			hourCounts,
			genres,
			totalGenreCount,
		};
	}, [entries, enrichedMap, year]);

	const maxMonthly = Math.max(1, ...data.monthlyPlays);
	const maxDay = Math.max(1, ...data.dayOfWeekCounts);
	const maxHour = Math.max(1, ...data.hourCounts);
	const dayNames = ["S", "M", "T", "W", "T", "F", "S"];
	const monthLabels = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

	return (
		<section className="mb-24">
			{/* Section header */}
			<h2 className="mb-2 font-heading text-4xl font-bold" style={{ color: accentColor }}>
				{label}
			</h2>

			{/* Stats row */}
			<div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
				<div>
					<span className="font-heading text-3xl font-bold text-text-primary">
						{data.totalHours}
					</span>
					<p className="text-xs font-light text-text-muted">hours watched</p>
				</div>
				<div>
					<span className="font-heading text-3xl font-bold text-text-primary">
						{data.hoursPerMonth}
					</span>
					<p className="text-xs font-light text-text-muted">per month</p>
				</div>
				<div>
					<span className="font-heading text-3xl font-bold text-text-primary">
						{data.hoursPerWeek}
					</span>
					<p className="text-xs font-light text-text-muted">per week</p>
				</div>
				<div>
					<span className="font-heading text-3xl font-bold text-text-primary">
						{data.hoursPerDay}
					</span>
					<p className="text-xs font-light text-text-muted">per day</p>
				</div>
			</div>

			{/* 4 charts in 2x2 grid */}
			<div className="mb-12 grid gap-6 sm:grid-cols-2">
				{/* Monthly plays */}
				<div>
					<p className="mb-2 text-xs font-light text-text-muted">plays by month</p>
					<div className="flex items-end gap-[2px]">
						{data.monthlyPlays.map((count, i) => (
							<div key={monthLabels[i]} className="flex flex-1 flex-col items-center">
								<div
									className="w-full rounded-t-sm transition-all"
									style={{
										height: `${Math.max((count / maxMonthly) * 60, 2)}px`,
										backgroundColor:
											count === maxMonthly && count > 0 ? accentColor : `${accentColor}40`,
									}}
								/>
								<span className="mt-1 text-[8px] text-text-muted">{monthLabels[i]}</span>
							</div>
						))}
					</div>
				</div>

				{/* Day of week */}
				<div>
					<p className="mb-2 text-xs font-light text-text-muted">plays by day of the week</p>
					<div className="flex items-end gap-1">
						{data.dayOfWeekCounts.map((count, i) => (
							<div key={dayNames[i]} className="flex flex-1 flex-col items-center">
								<div
									className="w-full rounded-t-sm transition-all"
									style={{
										height: `${Math.max((count / maxDay) * 60, 2)}px`,
										backgroundColor:
											count === maxDay && count > 0 ? accentColor : `${accentColor}40`,
									}}
								/>
								<span className="mt-1 text-[8px] text-text-muted">{dayNames[i]}</span>
							</div>
						))}
					</div>
				</div>

				{/* Time of day */}
				<div className="sm:col-span-2">
					<p className="mb-2 text-xs font-light text-text-muted">plays by time of day</p>
					<div className="flex items-end gap-[1px]">
						{data.hourCounts.map((count, hour) => (
							<div key={hour} className="flex-1" title={`${hour}:00 — ${count}`}>
								<div
									className="w-full rounded-t-sm transition-all"
									style={{
										height: `${Math.max((count / maxHour) * 50, 1)}px`,
										backgroundColor:
											count === maxHour && count > 0 ? accentColor : `${accentColor}40`,
									}}
								/>
							</div>
						))}
					</div>
					<div className="mt-1 flex justify-between text-[8px] text-text-muted">
						<span>12am</span>
						<span>6am</span>
						<span>12pm</span>
						<span>6pm</span>
						<span>12am</span>
					</div>
				</div>
			</div>

			{/* Top 10 */}
			{data.top10.length > 0 && (
				<div className="mb-12">
					<p className="mb-4 text-xs font-bold uppercase tracking-widest text-text-muted">
						Most Played
					</p>
					<div className="space-y-1">
						{data.top10.map((item, i) => {
							const posterUrl = tmdbPosterUrl(item.entry.posterPath, "sm");
							const timeStr = formatDuration(item.minutes);
							return (
								<Link
									key={item.entry.titleId}
									href={`/title/${item.entry.titleId}`}
									className="group flex items-center gap-4 rounded-lg py-2 transition-colors hover:bg-surface-raised/30"
								>
									<span
										className="w-8 text-right font-heading text-2xl font-bold"
										style={{
											color: `${accentColor}30`,
										}}
									>
										{i + 1}
									</span>
									{posterUrl ? (
										<Image
											src={posterUrl}
											alt={item.entry.title}
											width={36}
											height={54}
											className="h-14 w-9 rounded object-cover"
										/>
									) : (
										<div className="h-14 w-9 rounded bg-surface-raised" />
									)}
									<div className="min-w-0 flex-1">
										<p className="truncate text-sm font-medium text-text-primary group-hover:text-accent-red">
											{item.entry.title}
										</p>
										<p className="text-xs font-light text-text-muted">
											{item.count} {item.count === 1 ? "play" : "plays"}
											{timeStr && ` · ${timeStr}`}
										</p>
									</div>
								</Link>
							);
						})}
					</div>
				</div>
			)}

			{/* Genres */}
			{data.genres.length > 0 && (
				<div>
					<p className="mb-4 text-xs font-bold uppercase tracking-widest text-text-muted">Genres</p>
					<div className="space-y-2">
						{data.genres.map(([genre, count]) => {
							const percent =
								data.totalGenreCount > 0 ? Math.round((count / data.totalGenreCount) * 100) : 0;
							return (
								<div key={genre} className="flex items-center gap-3">
									<span className="w-8 text-right text-sm font-bold" style={{ color: accentColor }}>
										{percent}%
									</span>
									<span className="w-28 truncate text-sm font-light text-text-secondary">
										{genre}
									</span>
									<span className="text-xs text-text-muted">
										{count} {entries[0]?.mediaType === "tv" ? "shows" : "movies"}
									</span>
								</div>
							);
						})}
					</div>
				</div>
			)}
		</section>
	);
}

function formatDuration(minutes: number): string {
	if (minutes <= 0) return "";
	const days = Math.floor(minutes / 1440);
	const hours = Math.floor((minutes % 1440) / 60);
	const mins = minutes % 60;
	const parts: string[] = [];
	if (days > 0) parts.push(`${days}d`);
	if (hours > 0) parts.push(`${hours}h`);
	if (mins > 0 && days === 0) parts.push(`${mins}m`);
	return parts.join(" ");
}
