import type { RewatchedTitle } from "./types";

interface StreaksRecordsProps {
	longestStreak: number;
	mostInOneDay: number;
	mostInOneDayDate: string | null;
	mostRewatched: RewatchedTitle | null;
}

export function StreaksRecords({
	longestStreak,
	mostInOneDay,
	mostInOneDayDate,
	mostRewatched,
}: StreaksRecordsProps) {
	const dateStr = mostInOneDayDate
		? new Date(mostInOneDayDate).toLocaleDateString("en-US", {
				month: "short",
				day: "numeric",
			})
		: null;

	return (
		<section>
			<h3 className="mb-3 font-heading text-sm font-bold uppercase tracking-wider text-text-primary">
				Records
			</h3>
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
				<div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-surface p-5 text-center">
					<span className="text-2xl">🔥</span>
					<p className="font-heading text-3xl font-bold text-accent-red">{longestStreak}d</p>
					<p className="text-xs text-text-muted">Longest Streak</p>
				</div>
				<div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-surface p-5 text-center">
					<span className="text-2xl">⚡</span>
					<p className="font-heading text-3xl font-bold text-accent-gold">{mostInOneDay}</p>
					<p className="text-xs text-text-muted">
						Best Single Day
						{dateStr && <span className="block text-text-muted">{dateStr}</span>}
					</p>
				</div>
				<div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-surface p-5 text-center">
					<span className="text-2xl">🔁</span>
					{mostRewatched ? (
						<>
							<p className="font-heading text-3xl font-bold text-accent-purple">
								{mostRewatched.count}x
							</p>
							<p className="truncate text-xs text-text-muted">{mostRewatched.title}</p>
						</>
					) : (
						<p className="text-sm text-text-muted">No rewatches</p>
					)}
				</div>
			</div>
		</section>
	);
}
