interface TasteComparisonProps {
	avgUserRating: number;
	avgCriticRating: number;
}

export function TasteComparison({ avgUserRating, avgCriticRating }: TasteComparisonProps) {
	const diff = avgUserRating - avgCriticRating;
	const absDiff = Math.abs(diff);

	let verdict: string;
	if (absDiff < 0.5) {
		verdict = "Your taste aligns closely with critics.";
	} else if (diff > 0) {
		verdict = "You're more generous than critics — you see the best in things.";
	} else {
		verdict = "You're pickier than critics — high standards!";
	}

	return (
		<section>
			<h2 className="mb-4 font-heading text-lg font-bold text-text-primary">You vs. The Critics</h2>
			<div className="rounded-xl border border-border bg-surface p-4">
				<div className="mb-4 grid grid-cols-2 gap-4 text-center">
					<div>
						<p className="font-heading text-2xl font-bold text-accent-gold">
							{avgUserRating.toFixed(1)}
						</p>
						<p className="text-xs text-text-muted">Your Avg Rating</p>
					</div>
					<div>
						<p className="font-heading text-2xl font-bold text-accent-purple">
							{avgCriticRating.toFixed(1)}
						</p>
						<p className="text-xs text-text-muted">Critic Avg (TMDB)</p>
					</div>
				</div>
				<p className="text-center text-sm text-text-secondary">{verdict}</p>
			</div>
		</section>
	);
}
