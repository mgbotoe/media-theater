import { AnimateIn } from "@/components/ui/animate-in";

interface YirGenresProps {
	sortedGenres: [string, number][];
	accent: string;
	year: number;
}

export function YirGenres({ sortedGenres, accent, year }: YirGenresProps) {
	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-20 md:px-12">
				<p className="text-[11px] font-semibold uppercase tracking-[2px]" style={{ color: accent }}>
					Your {year} Taste
				</p>
				<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary">
					Genre Breakdown
				</h2>
				<div className="mt-6 space-y-2">
					{sortedGenres.map(([genre, count], i) => {
						const max = sortedGenres[0][1];
						const width = (count / max) * 100;
						return (
							<div
								key={genre}
								className="flex items-center gap-4"
								style={{ animation: `fadeUp 0.3s ease-out ${0.05 + i * 0.04}s both` }}
							>
								<span className="w-24 text-right text-sm text-text-secondary md:w-28">
									{genre}
								</span>
								<div className="h-7 flex-1 overflow-hidden rounded-full bg-white/[0.04]">
									<div
										className="flex h-full items-center rounded-full px-3 text-xs font-bold text-white transition-all duration-700"
										style={{ width: `${width}%`, background: accent }}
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
