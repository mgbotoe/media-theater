import type { ActorEntry } from "./types";

interface TopActorsProps {
	actors: ActorEntry[];
}

export function TopActors({ actors }: TopActorsProps) {
	if (actors.length === 0) return null;

	return (
		<section>
			<h3 className="mb-3 font-heading text-sm font-bold uppercase tracking-wider text-text-primary">
				Most-Watched Actors
			</h3>
			<div className="flex gap-4 overflow-x-auto pb-2">
				{actors.map((actor, i) => {
					const initials = actor.name
						.split(" ")
						.map((w) => w[0])
						.join("")
						.slice(0, 2)
						.toUpperCase();

					return (
						<div key={actor.name} className="flex w-20 flex-shrink-0 flex-col items-center gap-2">
							<div
								className={`flex h-14 w-14 items-center justify-center rounded-full text-lg font-bold text-text-primary ${
									i === 0 ? "ring-2 ring-accent-gold ring-offset-2 ring-offset-background" : ""
								}`}
								style={{
									background: "linear-gradient(135deg, rgba(139,92,246,0.4), rgba(20,184,166,0.4))",
								}}
							>
								{initials}
							</div>
							<p className="line-clamp-2 text-center text-xs font-medium leading-tight text-text-primary">
								{actor.name}
							</p>
							<p className="text-[10px] text-text-muted">{actor.count} titles</p>
						</div>
					);
				})}
			</div>
		</section>
	);
}
