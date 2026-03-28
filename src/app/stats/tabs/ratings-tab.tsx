import type { DiaryEntry } from "@/lib/hooks/use-diary";
import { EMOJI_LABELS, EMOJI_SCORES } from "@/lib/ratings";
import { cn } from "@/lib/utils";
import { TasteComparison } from "../components/taste-comparison";

interface RatingsTabProps {
	entries: DiaryEntry[];
	avgUserRating: number;
	avgCriticRating: number;
}

export function RatingsTab({ entries, avgUserRating, avgCriticRating }: RatingsTabProps) {
	const ratingCounts = new Map<string, number>();
	for (const entry of entries) {
		ratingCounts.set(entry.rating, (ratingCounts.get(entry.rating) || 0) + 1);
	}

	const ratedEntries = entries.filter((e) => EMOJI_SCORES[e.rating]);
	const sortedByRating = [...ratedEntries].sort(
		(a, b) => (EMOJI_SCORES[b.rating] ?? 0) - (EMOJI_SCORES[a.rating] ?? 0),
	);
	const mostGenerous = sortedByRating.slice(0, 3);
	const mostHarsh = sortedByRating.slice(-3).reverse();

	let tasteProfile: string;
	if (avgUserRating >= 8) {
		tasteProfile = "The Enthusiast — You find joy in almost everything you watch.";
	} else if (avgUserRating >= 6) {
		tasteProfile = "The Balanced Viewer — You appreciate quality but stay realistic.";
	} else {
		tasteProfile = "The Critic — Your high standards mean every high rating is earned.";
	}

	return (
		<div className="space-y-8">
			<section>
				<h2 className="mb-4 font-heading text-lg font-bold text-text-primary">
					Rating Distribution
				</h2>
				<div className="space-y-2">
					{Object.entries(EMOJI_LABELS).map(([emoji, label]) => {
						const count = ratingCounts.get(emoji) || 0;
						const percent = entries.length > 0 ? (count / entries.length) * 100 : 0;
						return (
							<div key={emoji} className="flex items-center gap-3">
								<span className="w-8 text-center text-lg">{emoji}</span>
								<span className="w-24 text-xs text-text-muted">{label}</span>
								<div className="flex-1">
									<div className="h-6 overflow-hidden rounded-full bg-surface-raised">
										<div
											className={cn(
												"flex h-full items-center rounded-full px-2 text-[10px] font-bold text-white transition-all",
												percent >= 50
													? "bg-accent-teal"
													: percent >= 25
														? "bg-accent-gold"
														: "bg-accent-purple",
											)}
											style={{
												width: `${Math.max(percent, count > 0 ? 8 : 0)}%`,
											}}
										>
											{count > 0 && count}
										</div>
									</div>
								</div>
							</div>
						);
					})}
				</div>
			</section>

			{avgUserRating > 0 && avgCriticRating > 0 && (
				<TasteComparison avgUserRating={avgUserRating} avgCriticRating={avgCriticRating} />
			)}

			{avgUserRating > 0 && (
				<section className="rounded-xl border border-border bg-surface p-5">
					<h2 className="mb-2 font-heading text-lg font-bold text-text-primary">
						Your Taste Profile
					</h2>
					<p className="text-sm text-text-secondary">{tasteProfile}</p>
				</section>
			)}

			<div className="grid gap-6 md:grid-cols-2">
				{mostGenerous.length > 0 && (
					<section>
						<h2 className="mb-3 font-heading text-sm font-bold text-text-primary">
							Most Generous Ratings
						</h2>
						<div className="space-y-1">
							{mostGenerous.map((e) => (
								<div key={e.id} className="flex items-center gap-2 text-sm">
									<span>{e.rating}</span>
									<span className="truncate text-text-secondary">{e.title}</span>
								</div>
							))}
						</div>
					</section>
				)}
				{mostHarsh.length > 0 && (
					<section>
						<h2 className="mb-3 font-heading text-sm font-bold text-text-primary">
							Harshest Ratings
						</h2>
						<div className="space-y-1">
							{mostHarsh.map((e) => (
								<div key={e.id} className="flex items-center gap-2 text-sm">
									<span>{e.rating}</span>
									<span className="truncate text-text-secondary">{e.title}</span>
								</div>
							))}
						</div>
					</section>
				)}
			</div>
		</div>
	);
}
