import { RATING_SOURCES } from "@/lib/constants";
import { cn, formatRating, getScoreTier, scoreTierTextClass } from "@/lib/utils";
import type { Rating } from "@/types/media";

interface RatingBadgeProps {
	ratings: Rating[];
	score: number | null;
	className?: string;
}

function getRatingBorderColor(source: string, value: number): string {
	const maxValue = RATING_SOURCES[source]?.maxValue ?? 10;
	const normalized = (value / maxValue) * 100;
	const tier = getScoreTier(normalized);
	return `border-rating-${tier}/20`;
}

export function RatingBadge({ ratings, score, className }: RatingBadgeProps) {
	if (ratings.length === 0 && score === null) return null;

	return (
		<div className={cn("flex flex-wrap items-center gap-2.5", className)}>
			{score !== null && (
				<div className="flex items-center gap-1.5 rounded-lg bg-surface-raised px-3 py-1.5">
					<span className="text-xs font-medium text-text-muted">Score</span>
					<span className="text-lg font-bold text-text-primary">{score}</span>
				</div>
			)}

			{ratings.map((rating) => {
				const source = RATING_SOURCES[rating.source];
				if (!source || rating.value === null || rating.value === undefined) return null;

				return (
					<div
						key={rating.source}
						className={cn(
							"flex flex-col items-center rounded-lg border bg-surface-raised px-3 py-1.5",
							getRatingBorderColor(rating.source, rating.value),
						)}
					>
						<span
							className={cn(
								"text-sm font-bold leading-tight",
								scoreTierTextClass(getScoreTier((rating.value / source.maxValue) * 100)),
							)}
						>
							{formatRating(rating.value, source.maxValue)}
						</span>
						<span className="text-[10px] font-medium text-text-muted">{source.label}</span>
					</div>
				);
			})}
		</div>
	);
}
