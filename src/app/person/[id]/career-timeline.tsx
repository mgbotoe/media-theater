"use client";

import { useMemo } from "react";
import { useDiary } from "@/lib/hooks/use-diary";
import type { PersonCredit } from "@/types/media";

interface CareerTimelineProps {
	credits: PersonCredit[];
	firstYear: number | null;
	lastYear: number | null;
}

/**
 * Horizontal year strip — one column per year from first to last credit, taller
 * bar = more credits that year, brand tint if you've watched any of them.
 * Makes "ACTIVE 51yr" legible as a lifetime shape instead of just a number.
 */
export function CareerTimeline({ credits, firstYear, lastYear }: CareerTimelineProps) {
	const { entries } = useDiary();

	const { bins, peak, peakYear } = useMemo(() => {
		if (!firstYear || !lastYear || lastYear <= firstYear) {
			return { bins: [], peak: 0, peakYear: null as number | null };
		}

		const watchedIds = new Set(entries.filter((e) => !e.deletedAt).map((e) => e.titleId));
		const byYear = new Map<number, { total: number; watched: number }>();

		for (const c of credits) {
			if (c.year === null || c.year < firstYear || c.year > lastYear) continue;
			const b = byYear.get(c.year) ?? { total: 0, watched: 0 };
			b.total += 1;
			if (watchedIds.has(c.id)) b.watched += 1;
			byYear.set(c.year, b);
		}

		const out: { year: number; total: number; watched: number }[] = [];
		let pk = 0;
		let pkYear: number | null = null;
		for (let y = firstYear; y <= lastYear; y++) {
			const b = byYear.get(y) ?? { total: 0, watched: 0 };
			out.push({ year: y, total: b.total, watched: b.watched });
			if (b.total > pk) {
				pk = b.total;
				pkYear = y;
			}
		}
		return { bins: out, peak: pk, peakYear: pkYear };
	}, [credits, entries, firstYear, lastYear]);

	if (bins.length === 0) return null;

	// Labels only for first, peak, and last so it stays breathable.
	const labelYears = new Set<number>([
		bins[0].year,
		bins[bins.length - 1].year,
		...(peakYear && peakYear !== bins[0].year && peakYear !== bins[bins.length - 1].year
			? [peakYear]
			: []),
	]);

	return (
		<div className="mt-10 border-t border-rule pt-6">
			<div className="mb-4 flex items-center justify-between font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
				<span>Career timeline</span>
				<span>
					Peak <span className="text-ink">{peakYear ?? "—"}</span>
					{peak > 0 && (
						<span className="ml-1.5 text-ink-faint">
							· {peak} credit{peak === 1 ? "" : "s"}
						</span>
					)}
				</span>
			</div>

			{/* Bars */}
			<div className="flex h-[64px] items-end gap-[2px]">
				{bins.map((b) => {
					const heightPct = peak > 0 ? Math.max((b.total / peak) * 100, b.total > 0 ? 8 : 2) : 2;
					const isWatched = b.watched > 0;
					return (
						<div
							key={b.year}
							className="group/bar relative flex-1"
							style={{ height: `${heightPct}%` }}
							title={`${b.year} · ${b.total} credit${b.total === 1 ? "" : "s"}${
								b.watched > 0 ? ` · ${b.watched} watched` : ""
							}`}
						>
							<div
								className={`h-full w-full transition-colors ${
									isWatched
										? "bg-brand/70 group-hover/bar:bg-brand"
										: b.total > 0
											? "bg-ink-faint/40 group-hover/bar:bg-ink-dim"
											: "bg-rule/50"
								}`}
							/>
						</div>
					);
				})}
			</div>

			{/* Year labels */}
			<div className="mt-2 flex items-baseline gap-[2px]">
				{bins.map((b) => (
					<div key={b.year} className="flex flex-1 justify-center">
						{labelYears.has(b.year) && (
							<span
								className={`font-mono text-[9px] tracking-[0.18em] tabular-nums uppercase ${
									b.year === peakYear ? "text-brand-ink" : "text-ink-faint"
								}`}
							>
								{b.year}
							</span>
						)}
					</div>
				))}
			</div>
		</div>
	);
}
