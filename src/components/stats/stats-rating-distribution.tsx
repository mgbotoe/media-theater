"use client";

import { useState } from "react";
import { AnimateIn } from "@/components/ui/animate-in";
import { AnimatedBar } from "./animated-bar";
import { SectionLabel } from "./shared";

interface RatingItem {
	emoji: string;
	label: string;
	count: number;
}

function getRatingPersonality(distribution: RatingItem[]): string {
	const total = distribution.reduce((sum, r) => sum + r.count, 0);
	if (total === 0) return "The Viewer";
	const topHalf = distribution.slice(0, 3).reduce((sum, r) => sum + r.count, 0);
	const ratio = topHalf / total;
	if (ratio > 0.7) return "The Optimist";
	if (ratio < 0.4) return "The Critic";
	return "The Balanced Viewer";
}

interface StatsRatingDistributionProps {
	distribution: RatingItem[];
	accent?: string;
}

export function StatsRatingDistribution({ distribution, accent }: StatsRatingDistributionProps) {
	const [hovered, setHovered] = useState<number | null>(null);
	const max = Math.max(...distribution.map((r) => r.count), 1);
	const total = distribution.reduce((sum, r) => sum + r.count, 0);
	const personality = getRatingPersonality(distribution);

	if (total === 0) return null;

	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-10 md:pt-16 md:px-12">
				<SectionLabel label="Your Ratings" color={accent} />
				<div className="mt-2 flex items-center justify-between">
					<h2 className="font-heading text-3xl font-bold text-text-primary md:text-4xl">
						{personality}
					</h2>
					{hovered !== null && distribution[hovered].count > 0 && (
						<p className="text-sm text-text-secondary">
							<span className="font-bold" style={{ color: accent || "var(--accent-purple)" }}>
								{Math.round((distribution[hovered].count / total) * 100)}%
							</span>
							{" · "}
							{distribution[hovered].count} titles
						</p>
					)}
				</div>
				<p className="mt-1 text-sm text-text-muted">{total} rated titles</p>
				<div className="mt-6 space-y-2.5">
					{distribution.map(({ emoji, label, count }, i) => {
						const width = (count / max) * 100;
						const isHovered = hovered === i;
						return (
							{/* biome-ignore lint/a11y/useFocusableInteractive: decorative hover state only */}
							<div
								key={emoji}
								role="group"
								className="flex cursor-default items-center gap-3 transition-transform duration-200"
								style={{ transform: isHovered ? "scaleY(1.06)" : undefined }}
								onMouseEnter={() => setHovered(i)}
								onMouseLeave={() => setHovered(null)}
							>
								<span className="w-8 text-center text-xl">{emoji}</span>
								<span
									className="w-24 text-right text-sm transition-colors duration-200"
									style={{ color: isHovered ? accent || "var(--accent-purple)" : undefined }}
								>
									{label}
								</span>
								<div className="h-8 flex-1 overflow-hidden rounded-full bg-white/[0.04]">
									{count > 0 && (
										<AnimatedBar
											width={width}
											color={accent || "var(--accent-purple)"}
											delay={i * 0.08}
											heightClass="h-8"
											brighten={isHovered}
										>
											{count}
										</AnimatedBar>
									)}
								</div>
							</div>
						);
					})}
				</div>
			</section>
		</AnimateIn>
	);
}
