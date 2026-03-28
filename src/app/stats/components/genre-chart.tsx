const GENRE_COLORS: Record<string, string> = {
	Action: "#EF4444",
	Comedy: "#F59E0B",
	Drama: "#8B5CF6",
	Horror: "#DC2626",
	"Science Fiction": "#06B6D4",
	Romance: "#EC4899",
	Thriller: "#F97316",
	Animation: "#10B981",
	Documentary: "#6366F1",
	Fantasy: "#A855F7",
	Crime: "#64748B",
	Adventure: "#22C55E",
	Mystery: "#7C3AED",
	Family: "#FB923C",
	Music: "#E879F9",
	War: "#78716C",
	History: "#B45309",
	Western: "#92400E",
};

interface GenreChartProps {
	genreCounts: Map<string, number>;
	total: number;
}

export function GenreChart({ genreCounts, total }: GenreChartProps) {
	if (genreCounts.size === 0) return null;

	const sorted = Array.from(genreCounts.entries())
		.sort((a, b) => b[1] - a[1])
		.slice(0, 8);

	const conicStops: string[] = [];
	let cumulative = 0;
	for (const [genre, count] of sorted) {
		const percent = (count / total) * 100;
		const color = GENRE_COLORS[genre] || "#94A3B8";
		conicStops.push(`${color} ${cumulative}% ${cumulative + percent}%`);
		cumulative += percent;
	}
	if (cumulative < 100) {
		conicStops.push(`#334155 ${cumulative}% 100%`);
	}

	return (
		<section>
			<h2 className="mb-4 font-heading text-lg font-bold text-text-primary">Genre Breakdown</h2>
			<div className="flex flex-col items-center gap-6 sm:flex-row">
				<div
					className="h-40 w-40 flex-shrink-0 rounded-full"
					style={{
						background: `conic-gradient(${conicStops.join(", ")})`,
					}}
				/>
				<div className="grid grid-cols-2 gap-x-6 gap-y-1">
					{sorted.map(([genre, count]) => (
						<div key={genre} className="flex items-center gap-2">
							<div
								className="h-3 w-3 rounded-sm"
								style={{ backgroundColor: GENRE_COLORS[genre] || "#94A3B8" }}
							/>
							<span className="text-xs text-text-secondary">
								{genre} ({count})
							</span>
						</div>
					))}
				</div>
			</div>
		</section>
	);
}
