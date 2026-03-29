import { AnimateIn } from "@/components/ui/animate-in";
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
	const max = Math.max(...distribution.map((r) => r.count), 1);
	const total = distribution.reduce((sum, r) => sum + r.count, 0);
	const personality = getRatingPersonality(distribution);

	if (total === 0) return null;

	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-20 md:px-12">
				<SectionLabel label="Your Ratings" color={accent} />
				<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary md:text-4xl">
					{personality}
				</h2>
				<p className="mt-1 text-sm text-text-muted">{total} rated titles</p>
				<div className="mt-6 space-y-2.5">
					{distribution.map(({ emoji, label, count }, i) => {
						const width = (count / max) * 100;
						return (
							<div
								key={emoji}
								className="flex items-center gap-3"
								style={{ animation: `fadeUp 0.3s ease-out ${0.05 + i * 0.04}s both` }}
							>
								<span className="w-8 text-center text-xl">{emoji}</span>
								<span className="w-24 text-right text-sm text-text-secondary">{label}</span>
								<div className="h-8 flex-1 overflow-hidden rounded-full bg-white/[0.04]">
									<div
										className="flex h-full items-center rounded-full px-3 text-xs font-bold text-white transition-all duration-700"
										style={{
											width: count > 0 ? `${Math.max(width, 6)}%` : "0%",
											background: accent || "var(--accent-purple)",
										}}
									>
										{count > 0 ? count : ""}
									</div>
								</div>
							</div>
						);
					})}
				</div>
			</section>
		</AnimateIn>
	);
}
