"use client";

interface DayPill {
	dateStr: string;
	label: string;
	isToday: boolean;
	isPast: boolean;
	count: number;
}

export function CalendarDayPills({ days }: { days: DayPill[] }) {
	return (
		<div className="scrollbar-hide sticky top-14 z-40 -mx-4 mt-4 flex gap-1.5 overflow-x-auto bg-background/80 px-4 py-2 backdrop-blur-lg md:-mx-8 md:px-8">
			{days.map((day) => (
				<button
					key={day.dateStr}
					type="button"
					onClick={() => {
						document
							.getElementById(`day-${day.dateStr}`)
							?.scrollIntoView({ behavior: "smooth", block: "start" });
					}}
					className={`flex flex-shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
						day.isToday
							? "bg-accent-teal/15 text-accent-teal"
							: day.isPast
								? "bg-surface-secondary text-text-muted"
								: "bg-black/[0.06] text-text-secondary hover:bg-black/[0.08]"
					}`}
				>
					{day.label}
					{day.count > 0 && (
						<span
							className={`flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold ${
								day.isToday ? "bg-accent-teal text-white" : "bg-black/[0.08] text-text-muted"
							}`}
						>
							{day.count}
						</span>
					)}
				</button>
			))}
		</div>
	);
}
