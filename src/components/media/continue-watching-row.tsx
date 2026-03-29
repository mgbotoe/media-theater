"use client";

import { X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { tmdbBackdropUrl } from "@/lib/constants";
import type { ContinueWatchingShow } from "@/lib/hooks/use-trakt-progress";
import { SectionHeader } from "./section-header";

interface ContinueWatchingRowProps {
	shows: ContinueWatchingShow[];
	onDismiss?: (tmdbId: string) => void;
}

function formatRuntime(minutes: number): string {
	if (minutes < 60) return `${minutes}m`;
	const h = Math.floor(minutes / 60);
	const m = minutes % 60;
	return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function formatTotalRemaining(remaining: number, runtimeMin: number | null): string {
	if (!runtimeMin || remaining <= 0) return "";
	const totalMin = remaining * runtimeMin;
	if (totalMin < 60) return `${totalMin}m`;
	const h = Math.floor(totalMin / 60);
	const m = totalMin % 60;
	if (h >= 24) {
		const d = Math.floor(h / 24);
		const rh = h % 24;
		return rh > 0 ? `${d}d ${rh}h` : `${d}d`;
	}
	return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function ContinueWatchingRow({ shows, onDismiss }: ContinueWatchingRowProps) {
	if (shows.length === 0) return null;

	return (
		<section>
			<SectionHeader title="Continue Watching" icon="▶" iconColor="purple" />
			<div className="scrollbar-hide flex gap-4 overflow-x-auto pb-4">
				{shows.map((show) => (
					<ContinueCard key={show.tmdbId} show={show} onDismiss={onDismiss} />
				))}
			</div>
		</section>
	);
}

function ContinueCard({
	show,
	onDismiss,
}: {
	show: ContinueWatchingShow;
	onDismiss?: (tmdbId: string) => void;
}) {
	const { progress, remaining } = show;
	const nextEp = progress.next_episode;
	const runtime = show.show?.episodeRuntime ?? null;
	const percent = progress.aired > 0 ? (progress.completed / progress.aired) * 100 : 0;

	const backdropUrl = tmdbBackdropUrl(show.show?.backdropPath ?? null, "md");
	const title = show.show?.title ?? `Show ${show.tmdbId}`;

	return (
		<Link
			href={`/title/tv-${show.tmdbId}`}
			className="group relative w-[320px] flex-shrink-0 sm:w-[360px]"
		>
			<div className="relative overflow-hidden rounded-xl transition-all duration-300 ease-out group-hover:-translate-y-1 group-hover:scale-[1.02] group-hover:shadow-[0_16px_48px_rgba(0,0,0,0.6),0_0_20px_var(--accent-purple-glow)]">
				{/* Backdrop image */}
				<div className="relative aspect-video">
					{backdropUrl ? (
						<>
							<div className="shimmer-skeleton absolute inset-0 rounded-xl" />
							<Image src={backdropUrl} alt={title} fill sizes="360px" className="object-cover" />
						</>
					) : (
						<div className="h-full w-full bg-gradient-to-br from-accent-purple/20 via-surface to-accent-teal/10" />
					)}

					{/* Gradient overlay */}
					<div className="absolute inset-0 bg-gradient-to-t from-[rgba(10,10,22,0.95)] via-[rgba(10,10,22,0.3)] to-transparent" />

					{/* Content overlay */}
					<div className="absolute inset-x-0 bottom-0 p-4">
						{/* Title */}
						<h3 className="font-heading text-[15px] font-bold leading-tight text-white">{title}</h3>

						{/* Next episode */}
						{nextEp && (
							<p className="mt-1 text-[12px] text-text-muted">
								<span className="font-medium text-accent-teal">
									S{nextEp.season} E{nextEp.number}
								</span>
								{nextEp.title ? <span className="text-text-muted"> — {nextEp.title}</span> : null}
							</p>
						)}

						{/* Metadata pills: runtime | remaining | total time */}
						<div className="mt-2.5 flex items-center gap-1.5 text-[10px] font-semibold">
							{runtime && (
								<span className="rounded bg-white/10 px-1.5 py-0.5 text-white/80 backdrop-blur-sm">
									{formatRuntime(runtime)}
								</span>
							)}
							<span className="rounded bg-accent-purple/20 px-1.5 py-0.5 text-accent-purple backdrop-blur-sm">
								{remaining} remaining
							</span>
							{runtime && remaining > 0 && (
								<span className="rounded bg-white/10 px-1.5 py-0.5 text-white/60 backdrop-blur-sm">
									{formatTotalRemaining(remaining, runtime)}
								</span>
							)}
						</div>
					</div>

					{/* Hover detail — progress + dismiss */}
					<div className="absolute inset-x-0 top-0 flex items-start justify-between p-4 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
						<span className="rounded-full bg-accent-purple/90 px-2.5 py-1 text-[10px] font-bold text-white shadow-lg backdrop-blur-sm">
							{Math.round(percent)}% complete
						</span>
						{onDismiss && (
							<button
								type="button"
								onClick={(e) => {
									e.preventDefault();
									e.stopPropagation();
									onDismiss(show.tmdbId);
								}}
								className="flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white/60 backdrop-blur-sm transition-colors hover:bg-accent-red/80 hover:text-white"
								title="Dismiss show"
							>
								<X className="h-3.5 w-3.5" />
							</button>
						)}
					</div>
				</div>

				{/* Progress bar at bottom edge */}
				<div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/10">
					<div
						className="h-full rounded-r-full bg-accent-purple transition-all duration-700"
						style={{ width: `${percent}%` }}
					/>
				</div>
			</div>
		</Link>
	);
}
