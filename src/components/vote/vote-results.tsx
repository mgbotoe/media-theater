"use client";

import { cn } from "@/lib/utils";
import type { ConvinceCardData, VoteTally } from "@/types/vote";

interface VoteResultsProps {
	cards: ConvinceCardData[];
	tallies: VoteTally[];
	winnerId: string | null;
}

export function VoteResults({ cards, tallies, winnerId }: VoteResultsProps) {
	const maxVotes = Math.max(1, ...tallies.map((t) => t.votes));

	// Sort by votes descending
	const sorted = [...cards].sort((a, b) => {
		const aVotes = tallies.find((t) => t.cardId === a.id)?.votes ?? 0;
		const bVotes = tallies.find((t) => t.cardId === b.id)?.votes ?? 0;
		return bVotes - aVotes;
	});

	return (
		<div className="space-y-3">
			{sorted.map((card, index) => {
				const tally = tallies.find((t) => t.cardId === card.id);
				const votes = tally?.votes ?? 0;
				const pct = Math.round((votes / maxVotes) * 100);
				const isWinner = card.id === winnerId;

				return (
					<div
						key={card.id}
						className={cn(
							"relative overflow-hidden border p-3 transition-all",
							isWinner ? "border-brand/40 bg-brand/5" : "border-rule bg-panel",
						)}
					>
						{/* Progress bar background */}
						<div
							className={cn(
								"absolute inset-y-0 left-0 transition-all duration-700 ease-out",
								isWinner ? "bg-brand/15" : "bg-panel-2",
							)}
							style={{ width: `${pct}%` }}
						/>

						<div className="relative z-10 flex items-center justify-between">
							<div className="flex items-center gap-3">
								<span className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-faint">
									#{index + 1}
								</span>
								<div>
									<h4
										className="font-serif text-sm font-medium text-ink"
										style={{ fontFamily: "var(--serif)" }}
									>
										{card.title}
										{isWinner && (
											<span className="ml-2 font-mono text-[10px] uppercase tracking-[0.14em] text-brand-ink">
												Winner
											</span>
										)}
									</h4>
									{tally?.voters && tally.voters.length > 0 && (
										<p className="text-xs text-ink-faint">{tally.voters.join(", ")}</p>
									)}
								</div>
							</div>
							<span className={cn("text-lg font-bold", isWinner ? "text-brand-ink" : "text-ink")}>
								{votes}
							</span>
						</div>
					</div>
				);
			})}
		</div>
	);
}
