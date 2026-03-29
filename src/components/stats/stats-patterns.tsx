"use client";

import { useState } from "react";

import { AnimateIn } from "@/components/ui/animate-in";
import { GlassCard, SectionLabel, formatHour, getTimePersonality } from "./shared";

interface StatsPatternProps {
	peakHour: number;
	peakDay: string;
	maxStreak: number;
	currentStreak: number;
	hourCounts: number[];
}

export function StatsPatterns({
	peakHour,
	peakDay,
	maxStreak,
	currentStreak,
	hourCounts,
}: StatsPatternProps) {
	const [hoveredHour, setHoveredHour] = useState<number | null>(null);

	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-10 md:pt-16 md:px-12">
				<SectionLabel label="Your Patterns" />
				<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary md:text-4xl">
					When you watch
				</h2>

				<div className="mt-8 grid gap-4 sm:grid-cols-3">
					<GlassCard
						label="Peak Hour"
						value={formatHour(peakHour)}
						sublabel={getTimePersonality(peakHour)}
						color="teal"
					/>
					<GlassCard
						label="Favorite Day"
						value={peakDay}
						sublabel="Your go-to day"
						color="gold"
					/>
					<GlassCard
						label="Best Streak"
						value={`${maxStreak} days`}
						sublabel={currentStreak > 0 ? `${currentStreak} days active 🔥` : "Start one today"}
						color="red"
					/>
				</div>

				{/* Interactive hourly chart */}
				<div className="mt-6 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-6">
					<div className="mb-3 flex items-center justify-between">
						<p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
							24-Hour Activity
						</p>
						{hoveredHour !== null && (
							<p className="text-xs text-text-secondary">
								<span className="font-bold text-accent-purple">{formatHour(hoveredHour)}</span>
								{" · "}
								{hourCounts[hoveredHour]} plays
							</p>
						)}
					</div>
					<div className="flex items-end gap-0.5" style={{ height: 112 }}>
						{hourCounts.map((count, hour) => {
							const max = Math.max(...hourCounts, 1);
							const barHeight = Math.max((count / max) * 100, 3);
							const isPeak = hour === peakHour;
							const isHovered = hour === hoveredHour;
							return (
								<button
									type="button"
									key={hour}
									className="relative flex-1 cursor-pointer"
									style={{ height: "100%" }}
									onMouseEnter={() => setHoveredHour(hour)}
									onMouseLeave={() => setHoveredHour(null)}
								>
									<div
										className={`absolute bottom-0 left-0 right-0 rounded-t transition-all duration-200 ${isPeak ? "bg-accent-purple" : isHovered ? "bg-accent-purple/60" : "bg-white/[0.08] hover:bg-white/[0.15]"}`}
										style={{ height: `${barHeight}%` }}
									/>
								</button>
							);
						})}
					</div>
					<div className="mt-1 flex justify-between text-[10px] text-text-muted">
						<span>12am</span>
						<span>6am</span>
						<span>12pm</span>
						<span>6pm</span>
						<span>11pm</span>
					</div>
				</div>
			</section>
		</AnimateIn>
	);
}
