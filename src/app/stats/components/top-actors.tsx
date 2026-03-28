interface TopActorsProps {
	actorCounts: Map<string, number>;
}

export function TopActors({ actorCounts }: TopActorsProps) {
	if (actorCounts.size === 0) return null;

	const top5 = Array.from(actorCounts.entries())
		.sort((a, b) => b[1] - a[1])
		.slice(0, 5);

	const maxCount = top5[0]?.[1] ?? 1;

	return (
		<section>
			<h2 className="mb-4 font-heading text-lg font-bold text-text-primary">
				Your Most-Watched Actors
			</h2>
			<div className="space-y-2">
				{top5.map(([name, count], i) => {
					const width = (count / maxCount) * 100;
					return (
						<div key={name} className="flex items-center gap-3">
							<span className="w-5 text-center text-xs font-bold text-text-muted">{i + 1}</span>
							<span className="w-32 truncate text-sm font-medium text-text-primary">{name}</span>
							<div className="flex-1">
								<div className="h-5 overflow-hidden rounded-full bg-surface-raised">
									<div
										className="flex h-full items-center rounded-full bg-accent-teal/70 px-2 text-[10px] font-bold text-white"
										style={{ width: `${Math.max(width, 12)}%` }}
									>
										{count} titles
									</div>
								</div>
							</div>
						</div>
					);
				})}
			</div>
		</section>
	);
}
