import Link from "next/link";

import { AnimateIn } from "@/components/ui/animate-in";
import { SectionLabel } from "./shared";

export function StatsYearLinks({ years }: { years: [number, number][] }) {
	const maxCount = Math.max(...years.map(([, c]) => c));
	const peakYear = years.find(([, c]) => c === maxCount)?.[0];

	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-10 md:px-12 md:pt-16">
				<SectionLabel label="Year in Review" />
				<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary md:text-4xl">
					Your story, year by year
				</h2>

				<div className="relative mt-10">
					{/* Timeline connector line */}
					<div className="absolute left-[23px] top-2 bottom-2 w-px bg-gradient-to-b from-accent-purple/40 via-accent-purple/20 to-transparent md:left-[27px]" />

					<div className="flex flex-col gap-1">
						{years.map(([year, count], i) => {
							const isPeak = year === peakYear;
							const pct = Math.round((count / maxCount) * 100);

							return (
								<Link
									key={year}
									href={`/stats/year/${year}`}
									className="group relative flex items-center gap-4 rounded-xl py-3 pl-2 pr-4 transition-all duration-300 hover:bg-white/[0.04] md:gap-6 md:pl-3 md:pr-6"
									style={{
										animation: `fadeUp 0.35s ease-out ${0.05 + i * 0.06}s both`,
									}}
								>
									{/* Timeline dot */}
									<div className="relative z-10 flex shrink-0 items-center justify-center">
										<div
											className={`size-3 rounded-full border-2 transition-all duration-300 ${
												isPeak
													? "border-accent-gold bg-accent-gold shadow-[0_0_8px_var(--accent-gold)]"
													: "border-accent-purple/50 bg-surface-elevated group-hover:border-accent-purple group-hover:bg-accent-purple/30"
											}`}
										/>
									</div>

									{/* Year label */}
									<span
										className={`w-14 shrink-0 font-heading text-xl font-bold transition-colors md:w-16 md:text-2xl ${
											isPeak
												? "text-accent-gold"
												: "text-text-primary group-hover:text-accent-purple"
										}`}
									>
										{year}
									</span>

									{/* Activity bar + count */}
									<div className="flex min-w-0 flex-1 items-center gap-3 md:gap-4">
										<div className="relative h-6 min-w-0 flex-1 overflow-hidden rounded-full bg-white/[0.04] md:h-7">
											<div
												className={`absolute inset-y-0 left-0 rounded-full transition-all duration-500 group-hover:brightness-125 ${
													isPeak
														? "bg-gradient-to-r from-accent-gold/60 to-accent-gold/25"
														: "bg-gradient-to-r from-accent-purple/50 to-accent-purple/15"
												}`}
												style={{ width: `${Math.max(pct, 8)}%` }}
											/>
											<span className="relative z-10 flex h-full items-center px-3 text-xs font-medium text-text-muted">
												{count} {count === 1 ? "play" : "plays"}
											</span>
										</div>

										{isPeak && (
											<span className="hidden shrink-0 rounded-full border border-accent-gold/25 bg-accent-gold/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent-gold sm:inline-block">
												Peak
											</span>
										)}
									</div>

									{/* Arrow */}
									<span className="shrink-0 text-sm text-text-muted transition-all duration-200 group-hover:translate-x-1 group-hover:text-accent-purple">
										→
									</span>
								</Link>
							);
						})}
					</div>
				</div>
			</section>
		</AnimateIn>
	);
}
