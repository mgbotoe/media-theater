import { AnimateIn } from "@/components/ui/animate-in";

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
			<section className="mx-auto max-w-[600px] px-4 pt-20 md:px-12">
				<div
					className="rounded-3xl border p-8 text-center md:p-12"
					style={{
						borderColor: `${accent}20`,
						background: `linear-gradient(135deg, ${accent}08, ${accent}03)`,
					}}
					id="year-summary-card"
				>
					<p className="text-[10px] font-semibold uppercase tracking-[3px] text-text-muted">
						CineVault · Year in Review
					</p>
					<h3 className="mt-4 font-heading text-5xl font-bold" style={{ color: accent }}>
						{year}
					</h3>
					<div className="mt-6 grid grid-cols-3 gap-4">
						<div>
							<p className="font-heading text-2xl font-bold text-text-primary">{totalPlays}</p>
							<p className="text-[10px] text-text-muted">plays</p>
						</div>
						<div>
							<p className="font-heading text-2xl font-bold text-text-primary">{totalHours}</p>
							<p className="text-[10px] text-text-muted">hours</p>
						</div>
						<div>
							<p className="font-heading text-2xl font-bold text-text-primary">{uniqueTitles}</p>
							<p className="text-[10px] text-text-muted">titles</p>
						</div>
					</div>
					{topGenreNames.length > 0 && (
						<div className="mt-4 flex flex-wrap justify-center gap-1.5">
							{topGenreNames.map((g) => (
								<span
									key={g}
									className="rounded-full px-2.5 py-0.5 text-[10px] font-medium"
									style={{ background: `${accent}15`, color: accent }}
								>
									{g}
								</span>
							))}
						</div>
					)}
					{personalityType && (
						<p className="mt-4 font-heading text-lg font-bold text-text-primary">
							{personalityType}
						</p>
					)}
				</div>
				<p className="mt-3 text-center text-[10px] text-text-muted">
					Screenshot to share your year
				</p>
			</section>
		</AnimateIn>
	);
}
