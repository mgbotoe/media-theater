import { Clock, Film, Flame, Star, Tv } from "lucide-react";
import Link from "next/link";
import type { EnrichedDiaryEntry } from "@/app/api/stats/enrich/route";
import type { DiaryEntry } from "@/lib/hooks/use-diary";
import { GenreChart } from "../components/genre-chart";
import { StatHeroCard } from "../components/stat-hero-card";
import { TopActors } from "../components/top-actors";

interface OverviewTabProps {
	entries: DiaryEntry[];
	enrichedData: EnrichedDiaryEntry[];
	totalRuntime: number;
	genreCounts: Map<string, number>;
	actorCounts: Map<string, number>;
	maxStreak: number;
	currentStreak: number;
}

export function OverviewTab({
	entries,
	enrichedData,
	totalRuntime,
	genreCounts,
	actorCounts,
	maxStreak,
	currentStreak,
}: OverviewTabProps) {
	const totalMovies = entries.filter((e) => e.mediaType === "movie").length;
	const totalTv = entries.filter((e) => e.mediaType === "tv").length;
	const streakValue = currentStreak > 0 ? currentStreak : maxStreak;
	const streakLabel = currentStreak > 0 ? "Current Streak" : "Best Streak";

	const topRated = entries
		.filter((e) => e.rating === "\u{1F929}" || e.rating === "\u{1F60D}")
		.slice(0, 5);

	return (
		<div className="space-y-8">
			<div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
				<StatHeroCard
					icon={<Star className="h-12 w-12" />}
					label="Total Watched"
					value={entries.length}
					gradient="linear-gradient(135deg, #8B5CF6, #6366F1)"
				/>
				<StatHeroCard
					icon={<Film className="h-12 w-12" />}
					label="Movies"
					value={totalMovies}
					gradient="linear-gradient(135deg, #EF4444, #8B5CF6)"
				/>
				<StatHeroCard
					icon={<Tv className="h-12 w-12" />}
					label="TV Shows"
					value={totalTv}
					gradient="linear-gradient(135deg, #14B8A6, #3B82F6)"
				/>
				<StatHeroCard
					icon={<Flame className="h-12 w-12" />}
					label={streakLabel}
					value={`${streakValue}d`}
					gradient="linear-gradient(135deg, #F59E0B, #EF4444)"
				/>
				{totalRuntime > 0 && (
					<StatHeroCard
						icon={<Clock className="h-12 w-12" />}
						label="Hours Watched"
						value={Math.round(totalRuntime / 60)}
						gradient="linear-gradient(135deg, #A855F7, #EC4899)"
					/>
				)}
			</div>

			{genreCounts.size > 0 && (
				<div className="grid gap-8 md:grid-cols-2">
					<GenreChart genreCounts={genreCounts} total={enrichedData.length} />
					<TopActors actorCounts={actorCounts} />
				</div>
			)}

			{topRated.length > 0 && (
				<section>
					<h2 className="mb-4 font-heading text-lg font-bold text-text-primary">Your Favorites</h2>
					<div className="space-y-2">
						{topRated.map((entry) => (
							<Link
								key={entry.id}
								href={`/title/${entry.titleId}`}
								className="flex items-center gap-3 rounded-lg border border-border bg-surface px-4 py-2 transition-colors hover:border-border-hover"
							>
								<span className="text-lg">{entry.rating}</span>
								<span className="font-heading text-sm font-medium text-text-primary">
									{entry.title}
								</span>
								<span className="text-xs text-text-muted">{entry.year}</span>
							</Link>
						))}
					</div>
				</section>
			)}
		</div>
	);
}
