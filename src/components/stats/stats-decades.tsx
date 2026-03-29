import { AnimateIn } from "@/components/ui/animate-in";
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
}

export function StatsDecades({ decades, accent }: StatsDecadesProps) {
	if (decades.length === 0) return null;

	const max = decades[0].count;
	const personality = getDecadePersonality(decades);

	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-20 md:px-12">
				<SectionLabel label="Through the Decades" color={accent} />
				<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary md:text-4xl">
					{personality}
				</h2>
				<div className="mt-6 space-y-2">
					{decades.slice(0, 8).map(({ decade, count }, i) => {
						const width = (count / max) * 100;
						return (
							<div
								key={decade}
								className="flex items-center gap-4"
								style={{ animation: `fadeUp 0.3s ease-out ${0.05 + i * 0.04}s both` }}
							>
								<span className="w-16 text-right font-heading text-sm font-bold text-text-secondary">
									{decade}
								</span>
								<div className="h-7 flex-1 overflow-hidden rounded-full bg-white/[0.04]">
									<div
										className="flex h-full items-center rounded-full px-3 text-xs font-bold text-white transition-all duration-700"
										style={{
											width: `${Math.max(width, 6)}%`,
											background: accent || "var(--accent-purple)",
										}}
									>
										{count}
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
