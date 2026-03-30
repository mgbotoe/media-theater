import type { CalendarEpisode } from "@/app/api/trakt/calendar/route";
import { AnimateIn } from "@/components/ui/animate-in";
import { CalendarEpisodeCard } from "./calendar-episode-card";

interface CalendarDayGroupProps {
	dateStr: string;
	label: string;
	isToday: boolean;
	isPast: boolean;
	episodes: CalendarEpisode[];
}

export function CalendarDayGroup({
	dateStr,
	label,
	isToday,
	isPast,
	episodes,
}: CalendarDayGroupProps) {
	return (
		<AnimateIn>
			<section id={`day-${dateStr}`}>
				{/* Day header */}
				<div className="mb-3 flex items-center gap-3">
					<h2
						className={`font-heading text-sm font-bold uppercase tracking-wider ${
							isToday ? "text-accent-teal" : isPast ? "text-text-muted" : "text-text-secondary"
						}`}
					>
						{label}
					</h2>
					<div
						className="h-px flex-1"
						style={{
							background: isToday
								? "linear-gradient(90deg, var(--accent-teal), transparent)"
								: "var(--border)",
						}}
					/>
					<span className="text-xs text-text-muted">{episodes.length}</span>
				</div>

				{/* Episode cards */}
				<div className="space-y-2">
					{episodes.map((ep) => (
						<CalendarEpisodeCard
							key={`${ep.showTmdbId}-s${ep.seasonNumber}e${ep.episodeNumber}`}
							episode={ep}
							isToday={isToday}
							isPast={isPast}
						/>
					))}
				</div>
			</section>
		</AnimateIn>
	);
}
