import { Clock, Film, Flame, Star, Tv } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { EnrichedDiaryEntry } from "@/app/api/stats/enrich/route";
import { tmdbPosterUrl } from "@/lib/constants";
import type { DiaryEntry } from "@/lib/hooks/use-diary";

interface OverviewTabProps {
	entries: DiaryEntry[];
	enrichedData: EnrichedDiaryEntry[];
	totalRuntime: number;
	genreCounts: Map<string, number>;
	actorCounts: Map<string, number>;
	maxStreak: number;
	currentStreak: number;
}

function StatPair({
	icon: Icon,
	value,
	label,
	color,
}: {
	icon: typeof Star;
	value: string | number;
	label: string;
	color: string;
}) {
	return (
		<div className="flex items-center gap-2">
			<Icon className="h-4 w-4" style={{ color }} />
			<span className="font-heading text-xl font-bold text-text-primary">{value}</span>
			<span className="text-sm font-light text-text-muted">{label}</span>
		</div>
	);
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
	const hours = Math.round(totalRuntime / 60);

	const topRated = entries
		.filter((e) => e.rating === "\u{1F929}" || e.rating === "\u{1F60D}")
		.slice(0, 10);

	const sortedGenres = [...genreCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
	const maxGenreCount = sortedGenres[0]?.[1] ?? 1;

	const sortedActors = [...actorCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
	const maxActorCount = sortedActors[0]?.[1] ?? 1;

	const moviePercent = entries.length > 0 ? Math.round((totalMovies / entries.length) * 100) : 50;

	return (
		<div className="space-y-16">
			{/* Stat ticker — no cards, just typography */}
			<div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-border/20 pb-6">
				<StatPair
					icon={Star}
					value={entries.length.toLocaleString()}
					label="watched"
					color="#F59E0B"
				/>
				<StatPair icon={Film} value={totalMovies} label="movies" color="#EF4444" />
				<StatPair icon={Tv} value={totalTv} label="shows" color="#14B8A6" />
				{hours > 0 && (
					<StatPair
						icon={Clock}
						value={`${hours.toLocaleString()}h`}
						label="watched"
						color="#A855F7"
					/>
				)}
				<StatPair icon={Flame} value={`${streakValue}d`} label="streak" color="#EF4444" />
			</div>

			{/* Movies vs TV split bar */}
			<section>
				<div className="mb-2 flex justify-between text-xs text-text-muted">
					<span className="flex items-center gap-1">
						<Film className="h-3 w-3 text-accent-red" />
						Movies {moviePercent}%
					</span>
					<span className="flex items-center gap-1">
						TV {100 - moviePercent}%
						<Tv className="h-3 w-3 text-accent-teal" />
					</span>
				</div>
				<div className="flex h-2 overflow-hidden rounded-full">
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
			</section>

			{/* Genre breakdown — horizontal bars, no donut */}
			{sortedGenres.length > 0 && (
				<section>
					<h2 className="mb-1 font-heading text-2xl font-bold text-text-primary">Genres</h2>
					<p className="mb-6 text-sm font-light text-text-muted">What you gravitate toward</p>
					<div className="space-y-3">
						{sortedGenres.map(([genre, count], i) => {
							const width = (count / maxGenreCount) * 100;
							const percent =
								enrichedData.length > 0 ? Math.round((count / enrichedData.length) * 100) : 0;
							return (
								<div key={genre} className="flex items-center gap-4">
									<span
										className={`w-28 truncate text-sm ${i === 0 ? "font-bold text-text-primary" : "font-light text-text-secondary"}`}
									>
										{genre}
									</span>
									<div className="h-4 flex-1 overflow-hidden rounded-full bg-surface-raised">
										<div
											className="h-full rounded-full transition-all"
											style={{
												width: `${width}%`,
												background:
													i === 0
														? "linear-gradient(90deg, #8B5CF6, #14B8A6)"
														: "rgba(139, 92, 246, 0.4)",
											}}
										/>
									</div>
									<span className="w-10 text-right text-xs text-text-muted">{percent}%</span>
								</div>
							);
						})}
					</div>
				</section>
			)}

			{/* Top actors — clean vertical list */}
			{sortedActors.length > 0 && (
				<section>
					<h2 className="mb-1 font-heading text-2xl font-bold text-text-primary">Actors</h2>
					<p className="mb-6 text-sm font-light text-text-muted">Faces you see the most</p>
					<div className="space-y-3">
						{sortedActors.map(([name, count], i) => {
							const width = (count / maxActorCount) * 100;
							const initials = name
								.split(" ")
								.map((w) => w[0])
								.join("")
								.slice(0, 2)
								.toUpperCase();
							return (
								<div key={name} className="flex items-center gap-4">
									<div
										className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-text-primary ${i === 0 ? "ring-2 ring-accent-gold ring-offset-1 ring-offset-background" : ""}`}
										style={{
											background:
												"linear-gradient(135deg, rgba(139,92,246,0.3), rgba(20,184,166,0.3))",
										}}
									>
										{initials}
									</div>
									<span
										className={`w-32 truncate text-sm ${i === 0 ? "font-bold text-text-primary" : "font-light text-text-secondary"}`}
									>
										{name}
									</span>
									<div className="h-3 flex-1 overflow-hidden rounded-full bg-surface-raised">
										<div
											className="h-full rounded-full bg-accent-teal/50"
											style={{ width: `${width}%` }}
										/>
									</div>
									<span className="text-xs text-text-muted">{count}</span>
								</div>
							);
						})}
					</div>
				</section>
			)}

			{/* Top rated — editorial list with posters */}
			{topRated.length > 0 && (
				<section>
					<h2 className="mb-1 font-heading text-2xl font-bold text-text-primary">Favorites</h2>
					<p className="mb-6 text-sm font-light text-text-muted">Your highest rated titles</p>
					<div className="space-y-1">
						{topRated.map((entry, i) => {
							const posterUrl = tmdbPosterUrl(entry.posterPath, "sm");
							return (
								<Link
									key={entry.id}
									href={`/title/${entry.titleId}`}
									className="group flex items-center gap-4 rounded-lg py-2 transition-colors hover:bg-surface-raised/50"
								>
									<span className="w-6 text-right font-heading text-lg font-bold text-text-muted/30">
										{i + 1}
									</span>
									{posterUrl ? (
										<Image
											src={posterUrl}
											alt={entry.title}
											width={32}
											height={48}
											className="h-12 w-8 rounded object-cover"
										/>
									) : (
										<div className="flex h-12 w-8 items-center justify-center rounded bg-surface-raised">
											<Film className="h-3 w-3 text-text-muted" />
										</div>
									)}
									<div className="min-w-0 flex-1">
										<p className="truncate text-sm font-medium text-text-primary group-hover:text-accent-red">
											{entry.title}
										</p>
										<p className="text-xs text-text-muted">{entry.year}</p>
									</div>
									<span className="text-lg">{entry.rating}</span>
								</Link>
							);
						})}
					</div>
				</section>
			)}

			{/* Year in Review link */}
			<Link
				href={`/stats/year/${new Date().getFullYear()}`}
				className="group flex items-center justify-between rounded-2xl border border-border/30 p-6 transition-all hover:border-accent-purple/50 hover:bg-surface-raised/30"
			>
				<div>
					<p className="font-heading text-lg font-bold text-text-primary group-hover:text-accent-purple">
						Year in Review
					</p>
					<p className="text-sm font-light text-text-muted">
						Your complete {new Date().getFullYear()} watching story
					</p>
				</div>
				<span className="font-heading text-4xl font-bold text-text-muted/20 group-hover:text-accent-purple/40">
					{new Date().getFullYear()}
				</span>
			</Link>
		</div>
	);
}
