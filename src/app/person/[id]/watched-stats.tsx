"use client";

import { useDiary } from "@/lib/hooks/use-diary";

interface PersonLedgerProps {
	creditIds: string[];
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
	totalCredits,
	firstYear,
	lastYear,
	careerYears,
}: PersonLedgerProps) {
	const { entries, loaded } = useDiary();
	const watchedEntries = loaded ? entries.filter((e) => creditIds.includes(e.titleId)) : [];
	const watchedCount = watchedEntries.length;
	const percentage = creditIds.length > 0 ? Math.round((watchedCount / creditIds.length) * 100) : 0;

	const firstSeen = watchedEntries
		.filter((e) => e.watchedAt)
		.sort((a, b) => (a.watchedAt || "").localeCompare(b.watchedAt || ""))[0];
	const firstSeenYear = firstSeen?.watchedAt?.slice(0, 4) ?? null;
	const firstSeenTitle = firstSeen?.title ?? null;

	return (
		<div className="mt-8 grid grid-cols-2 gap-6 border-t border-rule pt-6 md:grid-cols-4 md:gap-10">
			<Stat
				label="In Your Vault"
				value={loaded ? String(watchedCount) : "—"}
				sub={`of ${totalCredits} credits`}
				highlight
			/>
			<Stat label="Catalog" value={loaded ? `${percentage}%` : "—"} sub="complete" />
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
