"use client";

import { useTraktProgress } from "@/lib/hooks/use-trakt-progress";

interface TraktProgressBarProps {
	showId: string;
}

export function TraktProgressBar({ showId }: TraktProgressBarProps) {
	const { progress, loading } = useTraktProgress(showId);

	if (loading && !progress) {
		return <ProgressSkeleton />;
	}

	if (!progress || progress.progress.aired === 0) return null;

	const { aired, completed, next_episode, seasons } = progress.progress;
	const remaining = progress.remaining;
	const percent = Math.round((completed / aired) * 100);
	const isComplete = remaining === 0;

	return (
		<div className="space-y-4">
			<div className="flex items-center justify-between">
				<h3 className="text-base font-semibold text-text-primary">Trakt Progress</h3>
				<span className="text-sm text-text-muted">
					{isComplete ? "Complete" : `${completed} of ${aired} episodes watched`}
				</span>
			</div>

			{/* Overall progress bar */}
			<div className="h-2.5 overflow-hidden rounded-full bg-surface-raised">
				<div
					className="h-full rounded-full transition-all duration-500"
					style={{
						width: `${percent}%`,
						background: isComplete ? "var(--accent-teal)" : "var(--accent-purple)",
					}}
				/>
			</div>

			{/* Next episode callout */}
			{!isComplete && next_episode && (
				<div className="flex items-center gap-2 rounded-lg border border-accent-purple/15 bg-accent-purple/5 px-4 py-2.5">
					<span className="text-sm font-medium text-accent-purple">Next up</span>
					<span className="text-sm text-text-secondary">
						S{next_episode.season}E{next_episode.number}
						{next_episode.title ? ` \u2014 ${next_episode.title}` : ""}
					</span>
				</div>
			)}

			{/* Per-season mini progress bars */}
			{seasons.length > 1 && (
				<div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3 md:grid-cols-4">
					{seasons.map((s) => {
						const sPct = s.aired > 0 ? Math.round((s.completed / s.aired) * 100) : 0;
						const sDone = s.completed === s.aired && s.aired > 0;
						return (
							<div key={s.number} className="space-y-1">
								<div className="flex items-center justify-between text-xs text-text-muted">
									<span>S{s.number}</span>
									<span>
										{s.completed}/{s.aired}
									</span>
								</div>
								<div className="h-1.5 overflow-hidden rounded-full bg-surface-raised">
									<div
										className="h-full rounded-full transition-all duration-500"
										style={{
											width: `${sPct}%`,
											background: sDone ? "var(--accent-teal)" : "var(--accent-purple)",
										}}
									/>
								</div>
							</div>
						);
					})}
				</div>
			)}
		</div>
	);
}

function ProgressSkeleton() {
	return (
		<div className="animate-pulse space-y-3">
			<div className="flex items-center justify-between">
				<div className="h-5 w-32 rounded bg-surface-raised" />
				<div className="h-4 w-48 rounded bg-surface-raised" />
			</div>
			<div className="h-2.5 rounded-full bg-surface-raised" />
		</div>
	);
}
