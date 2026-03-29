import { AnimateIn } from "@/components/ui/animate-in";

interface YirTimelineProps {
	monthCounts: number[];
	monthNames: string[];
	peakMonth: string;
	accent: string;
}

export function YirTimeline({ monthCounts, monthNames, peakMonth, accent }: YirTimelineProps) {
	const max = Math.max(...monthCounts, 1);

	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-20 md:px-12">
				<p className="text-[11px] font-semibold uppercase tracking-[2px]" style={{ color: accent }}>
					Month by Month
				</p>
				<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary">
					{peakMonth} was your peak
				</h2>
				<div className="mt-6 flex gap-1.5 md:gap-2" style={{ height: 160 }}>
					{monthCounts.map((count, i) => {
						const barHeight = Math.max((count / max) * 100, 4);
						const isPeak = count === max && count > 0;
						return (
							<div key={monthNames[i]} className="relative flex-1">
								<span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-bold text-text-muted">
									{count || ""}
								</span>
								<div
									className="absolute bottom-5 left-0 right-0 rounded-t transition-all duration-500"
									style={{
										height: `${barHeight}%`,
										background: isPeak ? accent : "rgba(255,255,255,0.06)",
									}}
								/>
								<span className="absolute bottom-0 left-1/2 -translate-x-1/2 text-[10px] text-text-muted">
									{monthNames[i]}
								</span>
							</div>
						);
					})}
				</div>
			</section>
		</AnimateIn>
	);
}
