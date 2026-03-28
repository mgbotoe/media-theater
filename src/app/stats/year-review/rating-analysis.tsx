import { Film } from "lucide-react";
import Image from "next/image";
import { tmdbPosterUrl } from "@/lib/constants";
import type { RatingBucket, WatchItem } from "./types";

interface RatingAnalysisProps {
	ratingDistribution: RatingBucket[];
	avgRatingScore: number;
	highestRated: WatchItem | null;
	lowestRated: WatchItem | null;
}

function getVerdict(avg: number): { label: string; color: string } {
	if (avg >= 8) return { label: "Generous Viewer", color: "#14B8A6" };
	if (avg >= 6) return { label: "Balanced Critic", color: "#F59E0B" };
	return { label: "Tough Critic", color: "#EF4444" };
}

function MiniPoster({
	item,
	label,
	borderColor,
}: {
	item: WatchItem;
	label: string;
	borderColor: string;
}) {
	const posterUrl = tmdbPosterUrl(item.posterPath, "sm");
	return (
		<div
			className="flex gap-3 rounded-xl border border-border bg-surface p-3"
			style={{ borderLeftColor: borderColor, borderLeftWidth: "3px" }}
		>
			{posterUrl ? (
				<Image
					src={posterUrl}
					alt={item.title}
					width={40}
					height={60}
					className="h-15 w-10 rounded object-cover"
				/>
			) : (
				<div className="flex h-15 w-10 items-center justify-center rounded bg-surface-raised">
					<Film className="h-4 w-4 text-text-muted" />
				</div>
			)}
			<div className="flex flex-col justify-center">
				<p className="text-[10px] font-bold text-text-muted">{label}</p>
				<p className="text-xs font-medium text-text-primary">{item.title}</p>
				<span className="text-sm">{item.rating}</span>
			</div>
		</div>
	);
}

export function RatingAnalysis({
	ratingDistribution,
	avgRatingScore,
	highestRated,
	lowestRated,
}: RatingAnalysisProps) {
	const maxCount = Math.max(1, ...ratingDistribution.map((b) => b.count));
	const verdict = getVerdict(avgRatingScore);

	return (
		<section>
			<h3 className="mb-3 font-heading text-sm font-bold uppercase tracking-wider text-text-primary">
				Rating Analysis
			</h3>
			<div className="space-y-6">
				{/* Histogram */}
				<div className="flex items-end justify-center gap-3">
					{ratingDistribution.map((bucket) => {
						const height = maxCount > 0 ? (bucket.count / maxCount) * 80 : 0;
						return (
							<div key={bucket.emoji} className="flex flex-col items-center gap-1">
								{bucket.count > 0 && (
									<span className="text-[10px] text-text-muted">{bucket.count}</span>
								)}
								<div
									className="w-10 rounded-t-md transition-all"
									style={{
										height: `${Math.max(height, 4)}px`,
										backgroundColor:
											bucket.score >= 8 ? "#14B8A6" : bucket.score >= 5 ? "#F59E0B" : "#EF4444",
									}}
								/>
								<span className="text-xl">{bucket.emoji}</span>
							</div>
						);
					})}
				</div>

				{/* Verdict */}
				<div className="flex items-center justify-center gap-3">
					<span className="font-heading text-4xl font-bold text-accent-gold">
						{avgRatingScore.toFixed(1)}
					</span>
					<span
						className="rounded-full px-3 py-1 text-sm font-bold text-white"
						style={{ backgroundColor: verdict.color }}
					>
						{verdict.label}
					</span>
				</div>

				{/* Best/Worst */}
				{(highestRated || lowestRated) && (
					<div className="grid gap-3 sm:grid-cols-2">
						{highestRated && (
							<MiniPoster item={highestRated} label="Highest Rated" borderColor="#14B8A6" />
						)}
						{lowestRated && (
							<MiniPoster item={lowestRated} label="Lowest Rated" borderColor="#EF4444" />
						)}
					</div>
				)}
			</div>
		</section>
	);
}
