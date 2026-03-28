const MONTH_LABELS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const MONTH_NAMES = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
];

interface MonthlyActivityProps {
	monthlyPlays: number[];
	peakMonthIndex: number;
}

export function MonthlyActivity({ monthlyPlays, peakMonthIndex }: MonthlyActivityProps) {
	const maxCount = Math.max(1, ...monthlyPlays);
	const peakCount = monthlyPlays[peakMonthIndex] ?? 0;

	return (
		<section>
			<h3 className="mb-1 font-heading text-sm font-bold uppercase tracking-wider text-text-primary">
				Monthly Activity
			</h3>
			{peakCount > 0 && (
				<p className="mb-3 text-xs text-text-muted">
					Peak month:{" "}
					<span className="font-bold text-accent-gold">
						{MONTH_NAMES[peakMonthIndex]} — {peakCount} plays
					</span>
				</p>
			)}
			<div className="flex items-end gap-1">
				{monthlyPlays.map((count, i) => {
					const height = maxCount > 0 ? (count / maxCount) * 120 : 0;
					const isPeak = i === peakMonthIndex && count > 0;
					return (
						<div key={MONTH_LABELS[i]} className="flex flex-1 flex-col items-center gap-1">
							{count > 0 && <span className="text-[10px] font-bold text-text-muted">{count}</span>}
							<div
								className={`w-full rounded-t-md transition-all ${
									isPeak ? "bg-accent-gold" : "bg-accent-purple/50 hover:bg-accent-purple/80"
								}`}
								style={{
									height: `${Math.max(height, 4)}px`,
								}}
							/>
							<span className="text-[10px] text-text-muted">{MONTH_LABELS[i]}</span>
						</div>
					);
				})}
			</div>
		</section>
	);
}
