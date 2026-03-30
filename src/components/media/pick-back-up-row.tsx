"use client";

import { X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { tmdbPosterUrl } from "@/lib/constants";
import type { ContinueWatchingShow } from "@/lib/hooks/use-trakt-progress";
import { PosterFallback } from "./poster-fallback";
import { ScrollRow } from "./scroll-row";
import { SectionHeader } from "./section-header";

interface PickBackUpRowProps {
	shows: ContinueWatchingShow[];
	onDismiss?: (tmdbId: string) => void;
}

function timeAgo(dateStr: string | null): string {
	if (!dateStr) return "a while ago";
	const ms = Date.now() - new Date(dateStr).getTime();
	const days = Math.floor(ms / (1000 * 60 * 60 * 24));
	if (days < 30) return `${days}d ago`;
	const months = Math.floor(days / 30);
	if (months < 12) return `${months}mo ago`;
	const years = Math.floor(months / 12);
	return `${years}y ago`;
}

export function PickBackUpRow({ shows, onDismiss }: PickBackUpRowProps) {
	if (shows.length === 0) return null;

	// Sort: new-season first, then dormant — both by last_watched_at desc
	const sorted = [...shows].sort((a, b) => {
		if (a.category === "new-season" && b.category !== "new-season") return -1;
		if (b.category === "new-season" && a.category !== "new-season") return 1;
		const aTime = a.progress.last_watched_at ? new Date(a.progress.last_watched_at).getTime() : 0;
		const bTime = b.progress.last_watched_at ? new Date(b.progress.last_watched_at).getTime() : 0;
		return bTime - aTime;
	});

	return (
		<section>
			<SectionHeader title="Pick Back Up" icon="↩" iconColor="gold" />
			<ScrollRow className="gap-3.5 py-1 pb-4">
				{sorted.map((show) => (
					<DormantCard key={show.tmdbId} show={show} onDismiss={onDismiss} />
				))}
			</ScrollRow>
		</section>
	);
}

function DormantCard({
	show,
	onDismiss,
}: {
	show: ContinueWatchingShow;
	onDismiss?: (tmdbId: string) => void;
}) {
	const posterUrl = tmdbPosterUrl(show.show?.posterPath ?? null, "sm");
	const title = show.show?.title ?? `Show ${show.tmdbId}`;
	const isNewSeason = show.category === "new-season";
	const nextEp = show.progress.next_episode;

	// Find the latest unwatched season number for "new season" shows
	const newSeasonNum = isNewSeason
		? show.progress.seasons.find((s) => s.completed === 0 && s.aired > 0)?.number
		: null;

	return (
		<Link
			href={`/title/tv-${show.tmdbId}`}
			className="group w-[165px] flex-shrink-0 cursor-pointer"
		>
			<div
				className={`relative overflow-hidden rounded-[10px] transition-all duration-[350ms] ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.03] ${
					isNewSeason
						? "shadow-[0_0_0_1px_rgba(224,146,46,0.3)] group-hover:shadow-[0_14px_36px_rgba(0,0,0,0.5),0_0_20px_rgba(224,146,46,0.15)]"
						: "group-hover:shadow-[0_14px_36px_rgba(0,0,0,0.5),0_0_16px_var(--accent-purple-glow)]"
				}`}
			>
				{posterUrl ? (
					<div className="relative aspect-[2/3]">
						<div className="shimmer-skeleton absolute inset-0" />
						<Image
							src={posterUrl}
							alt={title}
							width={165}
							height={248}
							sizes="165px"
							className="relative aspect-[2/3] w-full object-cover"
						/>
					</div>
				) : (
					<div className="aspect-[2/3]">
						<PosterFallback title={title} />
					</div>
				)}

				{/* Gold glow overlay for new season */}
				{isNewSeason && (
					<div
						className="pointer-events-none absolute inset-0 animate-pulse rounded-[10px]"
						style={{
							background: "linear-gradient(135deg, rgba(224,146,46,0.15), transparent 60%)",
							animationDuration: "3s",
						}}
					/>
				)}

				{/* New Season badge */}
				{isNewSeason && (
					<div className="absolute top-2 right-2 rounded bg-accent-gold px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-black shadow-lg">
						{newSeasonNum ? `Season ${newSeasonNum}` : "New Season"}
					</div>
				)}

				{/* Dormant indicator — last watched */}
				{!isNewSeason && (
					<div className="absolute top-2 right-2 rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-medium text-accent-gold backdrop-blur-sm">
						{timeAgo(show.progress.last_watched_at)}
					</div>
				)}

				{/* Dismiss button — hover reveal */}
				{onDismiss && (
					<button
						type="button"
						onClick={(e) => {
							e.preventDefault();
							e.stopPropagation();
							onDismiss(show.tmdbId);
						}}
						className="absolute top-2 left-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white/80 opacity-0 backdrop-blur-sm transition-all group-hover:opacity-100 hover:bg-accent-red/80 hover:text-white"
						title="Dismiss show"
					>
						<X className="h-3 w-3" />
					</button>
				)}

				{/* Progress arc — small remaining count */}
				<div className="absolute bottom-2 left-2 flex h-6 items-center gap-1 rounded-full bg-black/60 px-2 backdrop-blur-sm">
					<span className="text-[10px] font-bold text-white">
						{show.remaining > 99 ? "99+" : show.remaining} left
					</span>
				</div>
			</div>

			<h4 className="mt-2.5 line-clamp-2 text-[13px] font-medium leading-[1.3] text-text-primary transition-colors duration-200 group-hover:text-accent-red">
				{title}
			</h4>
			{nextEp && (
				<span className="mt-0.5 block text-[11px] text-text-muted">
					S{nextEp.season} E{nextEp.number} next
				</span>
			)}
		</Link>
	);
}
