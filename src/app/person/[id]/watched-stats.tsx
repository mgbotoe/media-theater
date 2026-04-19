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
	const watchedEntries = loaded ? entries.filter((e) => creditIds.includes(e.titleId)) : [];
	const watchedCount = watchedEntries.length;

	// "Catalog" now measures watched against the must-see set (top 10 popular credits).
	// Watching 5 of 10 must-sees = 50% — meaningful for prolific actors where watching
	// 20/200 total credits would otherwise read as 10%.
	const watchedIds = new Set(watchedEntries.map((e) => e.titleId));
	const mustSeeWatched = mustSeeIds.filter((id) => watchedIds.has(id)).length;
	const mustSeePercentage =
		mustSeeIds.length > 0 ? Math.round((mustSeeWatched / mustSeeIds.length) * 100) : 0;

	const firstSeen = watchedEntries
		.filter((e) => e.watchedAt)
		.sort((a, b) => (a.watchedAt || "").localeCompare(b.watchedAt || ""))[0];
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
				sub={firstSeenTitle ? truncate(firstSeenTitle, 28).toUpperCase() : "not yet"}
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
