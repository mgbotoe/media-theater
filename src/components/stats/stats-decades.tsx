"use client";

import { useState } from "react";
import { AnimateIn } from "@/components/ui/animate-in";
import { AnimatedBar } from "./animated-bar";
import { SectionLabel } from "./shared";

interface DecadeItem {
	decade: string;
	count: number;
}

function getDecadePersonality(decades: DecadeItem[]): string {
	if (decades.length === 0) return "Time Traveler";
	const top = decades[0].decade;
	if (top.startsWith("202")) return "Living in the now";
	if (top.startsWith("201")) return "A 2010s kid at heart";
	if (top.startsWith("200")) return "Y2K nostalgia runs deep";
	if (top.startsWith("199")) return "Certified '90s kid";
	return `Stuck in the ${top}`;
}

interface StatsDecadesProps {
	decades: DecadeItem[];
	accent?: string;
	totalEntries?: number;
}

export function StatsDecades({ decades, accent, totalEntries }: StatsDecadesProps) {
	const [hovered, setHovered] = useState<number | null>(null);

	if (decades.length === 0) return null;

	const max = decades[0].count;
	const total = totalEntries || decades.reduce((sum, d) => sum + d.count, 0);
	const personality = getDecadePersonality(decades);

	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-10 md:pt-16 md:px-12">
				<SectionLabel label="Through the Decades" color={accent} />
				<div className="mt-2 flex items-center justify-between">
					<h2 className="font-heading text-3xl font-bold text-text-primary md:text-4xl">
						{personality}
					</h2>
					{hovered !== null && (
						<p className="text-sm text-text-secondary">
							<span className="font-bold" style={{ color: accent || "var(--accent-purple)" }}>
								{Math.round((decades[hovered].count / total) * 100)}%
							</span>
							{" · "}
							{decades[hovered].count} titles
						</p>
					)}
				</div>
				<div className="mt-6 space-y-2">
					{decades.slice(0, 8).map(({ decade, count }, i) => {
						const width = (count / max) * 100;
						const isHovered = hovered === i;
						return (
							{/* biome-ignore lint/a11y/useFocusableInteractive: decorative hover state only */}
							<div
								key={decade}
								role="group"
								className="flex cursor-default items-center gap-4 transition-transform duration-200"
								style={{ transform: isHovered ? "scaleY(1.06)" : undefined }}
								onMouseEnter={() => setHovered(i)}
								onMouseLeave={() => setHovered(null)}
							>
								<span
									className="w-16 text-right font-heading text-sm font-bold transition-colors duration-200"
									style={{ color: isHovered ? accent || "var(--accent-purple)" : undefined }}
								>
									{decade}
								</span>
								<div className="h-7 flex-1 overflow-hidden rounded-full bg-white/[0.04]">
									<AnimatedBar
										width={width}
										color={accent || "var(--accent-purple)"}
										delay={i * 0.06}
										brighten={isHovered}
									>
										{count}
									</AnimatedBar>
								</div>
							</div>
						);
					})}
				</div>
			</section>
		</AnimateIn>
	);
}
