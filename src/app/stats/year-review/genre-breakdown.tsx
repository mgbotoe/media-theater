import type { GenreSlice } from "./types";

const GENRE_COLORS = [
	"#8B5CF6",
	"#EF4444",
	"#14B8A6",
	"#F59E0B",
	"#3B82F6",
	"#EC4899",
	"#10B981",
	"#F97316",
];

interface GenreBreakdownProps {
	genreBreakdown: GenreSlice[];
}

export function GenreBreakdown({ genreBreakdown }: GenreBreakdownProps) {
	if (genreBreakdown.length === 0) return null;

	const totalCount = genreBreakdown.reduce((sum, g) => sum + g.count, 0);
	const maxCount = genreBreakdown[0]?.count ?? 1;

	// Build conic-gradient segments
	const conicStops: string[] = [];
	let cumulative = 0;
	for (let i = 0; i < genreBreakdown.length; i++) {
		const percent = (genreBreakdown[i].count / totalCount) * 100;
		const color = GENRE_COLORS[i % GENRE_COLORS.length];
		conicStops.push(`${color} ${cumulative}% ${cumulative + percent}%`);
		cumulative += percent;
	}
	if (cumulative < 100) {
		conicStops.push(`#334155 ${cumulative}% 100%`);
	}

	return (
		<section>
			<h3 className="mb-3 font-heading text-sm font-bold uppercase tracking-wider text-text-primary">
				Genre Breakdown
			</h3>
			<div className="grid gap-6 md:grid-cols-[1fr_1.5fr]">
				{/* Donut chart */}
				<div className="flex flex-col items-center gap-3">
					<div className="relative">
						<div
							className="h-36 w-36 rounded-full"
							style={{
								background: `conic-gradient(${conicStops.join(", ")})`,
							}}
						/>
						<div className="absolute inset-0 flex items-center justify-center">
							<div className="flex h-20 w-20 items-center justify-center rounded-full bg-surface">
								<span className="text-center text-[10px] font-bold text-text-muted">
									{genreBreakdown[0]?.name}
								</span>
							</div>
						</div>
					</div>
					<div className="flex flex-wrap justify-center gap-x-3 gap-y-1">
						{genreBreakdown.map((genre, i) => (
							<div key={genre.name} className="flex items-center gap-1">
								<div
									className="h-2 w-2 rounded-full"
									style={{
										backgroundColor: GENRE_COLORS[i % GENRE_COLORS.length],
									}}
								/>
								<span className="text-[10px] text-text-muted">{genre.name}</span>
							</div>
						))}
					</div>
				</div>

				{/* Bar list */}
				<div className="space-y-2">
					{genreBreakdown.map((genre, i) => {
						const width = (genre.count / maxCount) * 100;
						const hours = genre.hours >= 1 ? `${Math.round(genre.hours)}h` : "<1h";
						return (
							<div key={genre.name} className="flex items-center gap-3">
								<span
									className={`w-24 truncate text-sm ${i === 0 ? "font-bold text-text-primary" : "text-text-secondary"}`}
								>
									{genre.name}
								</span>
								<div className="h-5 flex-1 overflow-hidden rounded-full bg-surface-raised">
									<div
										className="h-full rounded-full"
										style={{
											width: `${width}%`,
											backgroundColor: GENRE_COLORS[i % GENRE_COLORS.length],
										}}
									/>
								</div>
								<span className="w-10 text-right text-xs text-text-muted">{hours}</span>
							</div>
						);
					})}
				</div>
			</div>
		</section>
	);
}
