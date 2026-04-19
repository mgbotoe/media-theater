"use client";

import { useDiary } from "@/lib/hooks/use-diary";

interface PersonLedgerProps {
	creditIds: string[];
	/** Must-see subset for catalog % — caller passes top 10 by popularity. */
	mustSeeIds: string[];
	totalCredits: number;
	firstYear: number | null;
	lastYear: number | null;
	careerYears: number | null;
}

/**
 * 4-col KPI ledger — canonical ledger pattern from the prototype's DETAIL template.
 * IN YOUR VAULT · HOURS · FIRST SEEN · CATALOG.
 * Hydrates watched data on mount (diary is client-side).
 */
export function PersonLedger({
	creditIds,
	mustSeeIds,
	totalCredits,
	firstYear,
	lastYear,
	careerYears,
}: PersonLedgerProps) {
	const { entries, loaded } = useDiary();

	// Dedupe diary entries to ONE per title — Trakt stores each rewatch as a separate
	// entry, so raw .length reports 1497 plays for 213 unique films. We keep the earliest
	// dated entry so "First Seen" picks the gateway watch, not the latest rewatch.
	const creditIdSet = new Set(creditIds);
	const byTitle = new Map<string, { title: string; watchedAt: string }>();
	if (loaded) {
		for (const e of entries) {
			if (e.deletedAt) continue;
			if (!creditIdSet.has(e.titleId)) continue;
			const prev = byTitle.get(e.titleId);
			const thisDate = e.watchedAt || "";
			const prevDate = prev?.watchedAt || "";
			// Keep if no prev, or this entry has a date and prev doesn't, or this date is earlier.
			if (!prev || (thisDate && !prevDate) || (thisDate && prevDate && thisDate < prevDate)) {
				byTitle.set(e.titleId, { title: e.title, watchedAt: thisDate });
			}
		}
	}
	const watchedCount = byTitle.size;
	const watchedIds = new Set(byTitle.keys());

	// "Must-Sees" KPI — watched against the must-see set (top 10 popular credits).
	const mustSeeWatched = mustSeeIds.filter((id) => watchedIds.has(id)).length;
	const mustSeePercentage =
		mustSeeIds.length > 0 ? Math.round((mustSeeWatched / mustSeeIds.length) * 100) : 0;

	// Pick earliest-dated entry across deduped titles. If NONE have a date (Trakt
	// sometimes imports rewatches without dates), show seen-count fallback.
	const dated = [...byTitle.entries()]
		.filter(([, v]) => v.watchedAt)
		.sort((a, b) => a[1].watchedAt.localeCompare(b[1].watchedAt));
	const firstSeen = dated[0]?.[1] ?? null;
	const firstSeenYear = firstSeen?.watchedAt?.slice(0, 4) ?? null;
	const firstSeenTitle = firstSeen?.title ?? null;

	return (
		<div className="mt-8 grid grid-cols-2 gap-6 border-t border-rule pt-6 md:grid-cols-4 md:gap-10">
			<Stat
				label="You've Seen"
				value={loaded ? String(watchedCount) : "—"}
				sub={`of ${totalCredits} credits`}
				highlight
			/>
			<Stat
				label="Must-Sees"
				value={loaded ? `${mustSeeWatched}/${mustSeeIds.length}` : "—"}
				sub={`${mustSeePercentage}% complete`}
			/>
			<Stat
				label="First Seen"
				value={firstSeenYear ?? "—"}
				sub={
					firstSeenTitle
						? truncate(firstSeenTitle, 28).toUpperCase()
						: watchedCount > 0
							? "date unknown"
							: "not yet"
				}
			/>
			<Stat
				label="Active"
				value={careerYears ? `${careerYears}yr` : "—"}
				sub={firstYear && lastYear ? `${firstYear}–${lastYear}` : ""}
			/>
		</div>
	);
}

function Stat({
	label,
	value,
	sub,
	highlight,
}: {
	label: string;
	value: string;
	sub?: string;
	highlight?: boolean;
}) {
	return (
		<div>
			<div className="font-mono text-[9px] tracking-[0.2em] text-ink-faint uppercase">{label}</div>
			<div
				className={`mt-1.5 font-serif text-3xl font-medium tabular-nums md:text-4xl ${
					highlight ? "text-brand-ink" : "text-ink"
				}`}
			>
				{value}
			</div>
			{sub && (
				<div className="mt-1 font-mono text-[9px] tracking-[0.16em] text-ink-faint uppercase">
					{sub}
				</div>
			)}
		</div>
	);
}

function truncate(s: string, n: number): string {
	return s.length <= n ? s : `${s.slice(0, n - 1)}…`;
}
