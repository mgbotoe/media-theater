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
					className="overflow-hidden border p-8 text-center md:p-12"
					style={{
						borderColor: `${accent}30`,
						background: `linear-gradient(160deg, ${accent}15, ${accent}05 50%, ${accent}10)`,
					}}
					id="year-summary-card"
				>
					<p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-faint">
						CineVault · Year in Review
					</p>
					<h3
						className="mt-4 font-serif text-6xl font-medium md:text-7xl"
						style={{ color: accent }}
					>
						{year}
					</h3>

					{personalityType && (
						<p className="mt-3 font-serif text-xl font-medium text-ink">{personalityType}</p>
					)}

					<div className="mt-6 grid grid-cols-3 gap-4">
						<div>
							<p className="font-serif text-3xl font-medium text-ink md:text-4xl">
								<AnimatedCounter value={totalPlays} />
							</p>
							<p className="mt-0.5 font-mono text-[11px] text-ink-faint">plays</p>
						</div>
						<div>
							<p className="font-serif text-3xl font-medium text-ink md:text-4xl">
								<AnimatedCounter value={totalHours} delay={100} />
							</p>
							<p className="mt-0.5 font-mono text-[11px] text-ink-faint">hours</p>
						</div>
						<div>
							<p className="font-serif text-3xl font-medium text-ink md:text-4xl">
								<AnimatedCounter value={uniqueTitles} delay={200} />
							</p>
							<p className="mt-0.5 font-mono text-[11px] text-ink-faint">titles</p>
						</div>
					</div>

					{topGenreNames.length > 0 && (
						<div className="mt-5 flex flex-wrap justify-center gap-1.5">
							{topGenreNames.map((g) => (
								<span
									key={g}
									className="rounded-[2px] px-3 py-1 font-mono text-[11px] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-125"
									style={{ background: `${accent}20`, color: accent }}
								>
									{g}
								</span>
							))}
						</div>
					)}
				</div>
				<p className="mt-3 text-center font-mono text-[10px] text-ink-faint">
					Screenshot to share your year
				</p>
			</section>
		</AnimateIn>
	);
}
