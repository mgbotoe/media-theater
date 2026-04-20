"use client";

import { useMemo } from "react";
import { useDiary } from "@/lib/hooks/use-diary";

interface TitleHistoryProps {
	titleId: string;
}

/**
 * "Your History" section — pulls every diary entry for this title from useDiary.
 * Renders as an editorial ledger + row list of prior watches. Mirrors the
 * DETAIL-template KPI ledger + row pattern used on the Person page.
 * Hidden entirely when there's no history.
 */
export function TitleHistory({ titleId }: TitleHistoryProps) {
	const { entries, loaded } = useDiary();

	const watches = useMemo(() => {
		if (!loaded) return [];
		return entries
			.filter((e) => !e.deletedAt && e.titleId === titleId)
			.sort((a, b) => (b.watchedAt || "").localeCompare(a.watchedAt || ""));
	}, [entries, loaded, titleId]);

	if (!loaded || watches.length === 0) return null;

	// Pick the most recent rating (rewatches can change your score)
	const latestRated = watches.find((w) => w.rating);
	const yourRating = latestRated?.rating ?? null;

	// First dated watch = gateway (earliest with a watchedAt)
	const datedWatches = watches.filter((w) => w.watchedAt);
	const firstWatch = datedWatches[datedWatches.length - 1] ?? null;
	const lastWatch = datedWatches[0] ?? null;

	const viewLabel = watches.length === 1 ? "view" : "views";

	return (
		<section className="mx-auto mt-14 max-w-[1400px] px-4 md:px-12">
			{/* Editorial beat — no /NN/ number (client-side-conditional; numbered sections stay stable) */}
			<div className="mb-6 flex items-baseline justify-between gap-6 border-b border-rule pb-5">
				<div>
					<div className="mb-2 flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
						<span className="text-brand-ink">YOUR FILE</span>
						<span className="text-brand">·</span>
						<span>Personal record</span>
					</div>
					<h2
						className="font-serif text-3xl font-medium text-ink md:text-4xl"
						style={{ letterSpacing: "-0.01em" }}
					>
						You&apos;ve{" "}
						<em className="text-brand-ink" style={{ fontStyle: "italic" }}>
							{watches.length === 1 ? "seen it once." : `seen it ${watches.length}×.`}
						</em>
					</h2>
				</div>
				<span className="font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
					{watches.length} {viewLabel}
				</span>
			</div>

			{/* KPI ledger — 4 stats */}
			<div className="grid grid-cols-2 gap-6 border-b border-rule pb-6 md:grid-cols-4 md:gap-10">
				<Stat
					label="Views"
					value={String(watches.length)}
					sub={viewLabel.toUpperCase()}
					highlight
				/>
				<Stat
					label="Your Rating"
					value={yourRating ?? "—"}
					sub={yourRating ? "★ of 10" : "not rated"}
				/>
				<Stat
					label="First Seen"
					value={firstWatch?.watchedAt?.slice(0, 4) ?? "—"}
					sub={
						firstWatch?.watchedAt
							? formatDate(firstWatch.watchedAt).toUpperCase()
							: watches.length > 0
								? "date unknown"
								: ""
					}
				/>
				<Stat
					label="Last Seen"
					value={lastWatch?.watchedAt?.slice(0, 4) ?? "—"}
					sub={
						lastWatch?.watchedAt
							? formatDate(lastWatch.watchedAt).toUpperCase()
							: watches.length > 0
								? "date unknown"
								: ""
					}
				/>
			</div>

			{/* Row list — every entry with date / rating / notes */}
			<div className="mt-6 flex flex-col gap-2">
				{watches.map((w, i) => (
					<div
						key={w.id}
						className="grid grid-cols-[auto_1fr_auto] items-baseline gap-5 border-l-2 border-rule bg-panel px-5 py-3 md:grid-cols-[auto_auto_1fr_auto] md:gap-6"
						style={{ animation: `fadeUp 0.3s ease-out ${i * 0.03}s backwards` }}
					>
						<span className="font-mono text-[10px] tracking-[0.18em] text-ink-faint tabular-nums uppercase">
							{String(watches.length - i).padStart(2, "0")}
						</span>
						<span className="font-mono text-[11px] tracking-[0.16em] text-ink-dim tabular-nums uppercase">
							{w.watchedAt ? formatDate(w.watchedAt) : "—"}
						</span>
						<span className="min-w-0 font-serif text-sm italic leading-snug text-ink-dim md:text-base">
							{w.notes ? `"${w.notes}"` : <span className="text-ink-whisper">—</span>}
						</span>
						{w.rating && (
							<span className="font-serif text-lg font-medium text-brand-ink tabular-nums md:text-xl">
								★ {w.rating}
							</span>
						)}
					</div>
				))}
			</div>
		</section>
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

function formatDate(iso: string): string {
	if (!iso) return "—";
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
	return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
