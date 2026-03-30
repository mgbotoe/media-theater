import { AnimateIn } from "@/components/ui/animate-in";
import { AnimatedCounter } from "@/components/ui/animated-counter";

interface YirShareCardProps {
	year: number;
	totalPlays: number;
	totalHours: number;
	uniqueTitles: number;
	topGenreNames: string[];
	personalityType: string | null;
	accent: string;
}

export function YirShareCard({
	year,
	totalPlays,
	totalHours,
	uniqueTitles,
	topGenreNames,
	personalityType,
	accent,
}: YirShareCardProps) {
	return (
		<AnimateIn>
			<section className="mx-auto max-w-[600px] px-4 pt-10 md:pt-16 md:px-12">
				<div
					className="overflow-hidden rounded-3xl border p-8 text-center md:p-12"
					style={{
						borderColor: `${accent}30`,
						background: `linear-gradient(160deg, ${accent}15, ${accent}05 50%, ${accent}10)`,
					}}
					id="year-summary-card"
				>
					<p className="text-[10px] font-semibold uppercase tracking-[3px] text-text-muted">
						CineVault · Year in Review
					</p>
					<h3
						className="mt-4 font-heading text-6xl font-bold md:text-7xl"
						style={{ color: accent }}
					>
						{year}
					</h3>

					{personalityType && (
						<p className="mt-3 font-heading text-xl font-bold text-text-primary">
							{personalityType}
						</p>
					)}

					<div className="mt-6 grid grid-cols-3 gap-4">
						<div>
							<p className="font-heading text-3xl font-bold text-text-primary md:text-4xl">
								<AnimatedCounter value={totalPlays} />
							</p>
							<p className="mt-0.5 text-[11px] text-text-muted">plays</p>
						</div>
						<div>
							<p className="font-heading text-3xl font-bold text-text-primary md:text-4xl">
								<AnimatedCounter value={totalHours} delay={100} />
							</p>
							<p className="mt-0.5 text-[11px] text-text-muted">hours</p>
						</div>
						<div>
							<p className="font-heading text-3xl font-bold text-text-primary md:text-4xl">
								<AnimatedCounter value={uniqueTitles} delay={200} />
							</p>
							<p className="mt-0.5 text-[11px] text-text-muted">titles</p>
						</div>
					</div>

					{topGenreNames.length > 0 && (
						<div className="mt-5 flex flex-wrap justify-center gap-1.5">
							{topGenreNames.map((g) => (
								<span
									key={g}
									className="rounded-full px-3 py-1 text-[11px] font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:brightness-125"
									style={{ background: `${accent}20`, color: accent }}
								>
									{g}
								</span>
							))}
						</div>
					)}
				</div>
				<p className="mt-3 text-center text-[10px] text-text-muted">
					Screenshot to share your year
				</p>
			</section>
		</AnimateIn>
	);
}
