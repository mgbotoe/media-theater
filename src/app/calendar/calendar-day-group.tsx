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
				{/* Day header — canonical mono label + rule accent */}
				<div className="mb-3 flex items-center gap-3">
					<h2
						className={`font-mono text-[11px] tracking-[0.2em] uppercase ${
							isToday ? "text-brand-ink" : isPast ? "text-ink-faint" : "text-ink-dim"
						}`}
					>
						{label}
					</h2>
					<div
						className="h-px flex-1"
						style={{
							background: isToday
								? "linear-gradient(90deg, var(--brand), transparent)"
								: "var(--rule)",
						}}
					/>
					<span className="font-mono text-[10px] tracking-[0.16em] text-ink-faint tabular-nums">
						{episodes.length}
					</span>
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
