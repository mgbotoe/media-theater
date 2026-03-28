import { Clock, Film, Play, Tv } from "lucide-react";
import { StatHeroCard } from "../components/stat-hero-card";

interface HeroSummaryProps {
	year: number;
	years: number[];
	totalPlays: number;
	totalMovies: number;
	totalTv: number;
	totalHours: number;
	onYearChange: (year: number) => void;
}

export function HeroSummary({
	year,
	years,
	totalPlays,
	totalMovies,
	totalTv,
	totalHours,
	onYearChange,
}: HeroSummaryProps) {
	const moviePercent = totalPlays > 0 ? Math.round((totalMovies / totalPlays) * 100) : 50;

	return (
		<div
			className="rounded-3xl p-6 md:p-8"
			style={{
				background: "linear-gradient(135deg, #1a1a2e 0%, #2d1b69 50%, #1a1a2e 100%)",
			}}
		>
			<div className="mb-6 flex items-center justify-between">
				<div>
					<p className="text-xs font-bold uppercase tracking-widest text-accent-gold">
						Year in Review
					</p>
					<h2 className="font-heading text-5xl font-bold text-white">{year}</h2>
				</div>
				<select
					value={year}
					onChange={(e) => onYearChange(Number(e.target.value))}
					className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-sm text-white"
				>
					{years.map((y) => (
						<option key={y} value={y} className="bg-surface text-text-primary">
							{y}
						</option>
					))}
				</select>
			</div>

			<div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
				<StatHeroCard
					icon={<Play className="h-12 w-12" />}
					label="Total Plays"
					value={totalPlays}
					gradient="linear-gradient(135deg, #8B5CF6, #6366F1)"
				/>
				<StatHeroCard
					icon={<Clock className="h-12 w-12" />}
					label="Hours Watched"
					value={`${totalHours}h`}
					gradient="linear-gradient(135deg, #F59E0B, #EF4444)"
				/>
				<StatHeroCard
					icon={<Film className="h-12 w-12" />}
					label="Movies"
					value={totalMovies}
					gradient="linear-gradient(135deg, #EF4444, #8B5CF6)"
				/>
				<StatHeroCard
					icon={<Tv className="h-12 w-12" />}
					label="TV Episodes"
					value={totalTv}
					gradient="linear-gradient(135deg, #14B8A6, #3B82F6)"
				/>
			</div>

			{/* Movies vs TV split bar */}
			<div className="space-y-1">
				<div className="flex justify-between text-xs text-white/60">
					<span>Movies {moviePercent}%</span>
					<span>TV {100 - moviePercent}%</span>
				</div>
				<div className="flex h-3 overflow-hidden rounded-full">
					<div
						className="transition-all"
						style={{
							width: `${moviePercent}%`,
							background: "linear-gradient(90deg, #EF4444, #8B5CF6)",
						}}
					/>
					<div
						className="transition-all"
						style={{
							width: `${100 - moviePercent}%`,
							background: "linear-gradient(90deg, #14B8A6, #3B82F6)",
						}}
					/>
				</div>
			</div>
		</div>
	);
}
