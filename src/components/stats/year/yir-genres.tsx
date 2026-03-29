import { AnimatedBar } from "@/components/stats/animated-bar";
import { AnimateIn } from "@/components/ui/animate-in";

interface YirGenresProps {
	sortedGenres: [string, number][];
	accent: string;
	year: number;
}

export function YirGenres({ sortedGenres, accent, year }: YirGenresProps) {
	const max = sortedGenres[0]?.[1] ?? 1;

	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-10 md:pt-16 md:px-12">
				<p className="text-[11px] font-semibold uppercase tracking-[2px]" style={{ color: accent }}>
					Your {year} Taste
				</p>
				<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary">
					Genre Breakdown
				</h2>
				<div className="mt-6 space-y-2">
					{sortedGenres.map(([genre, count], i) => {
						const width = (count / max) * 100;
						return (
							<div key={genre} className="flex items-center gap-4">
								<span className="w-24 text-right text-sm text-text-secondary md:w-28">
									{genre}
								</span>
								<div className="h-7 flex-1 overflow-hidden rounded-full bg-white/[0.04]">
									<AnimatedBar width={width} color={accent} delay={i * 0.06}>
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
