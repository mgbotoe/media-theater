"use client";

import Image from "next/image";
import Link from "next/link";

import { tmdbBackdropUrl, tmdbPosterUrl } from "@/lib/constants";
import { cn, formatRuntime, getScoreTier, scoreTierTextClass } from "@/lib/utils";
import type { ConvinceCardData } from "@/types/vote";

interface ConvinceCardProps {
	card: ConvinceCardData;
	isWinner?: boolean;
	compact?: boolean;
	children?: React.ReactNode;
}

export function ConvinceCard({ card, isWinner, compact, children }: ConvinceCardProps) {
	const backdropUrl = tmdbBackdropUrl(card.backdropPath, "md");
	const posterUrl = tmdbPosterUrl(card.posterPath, "md");

	return (
		<div
			className={cn(
				"group/card relative overflow-hidden rounded-2xl border transition-all duration-300",
				isWinner
					? "border-accent-purple/40 shadow-[0_0_24px_rgba(139,92,246,0.2)]"
					: "border-border hover:border-border/80",
			)}
		>
			{/* Backdrop */}
			{backdropUrl && (
				<div className="absolute inset-0 z-0">
					<Image
						src={backdropUrl}
						alt=""
						fill
						className="object-cover opacity-20 transition-opacity duration-300 group-hover/card:opacity-30"
					/>
					<div className="absolute inset-0 bg-gradient-to-t from-surface-primary via-surface-primary/80 to-transparent" />
				</div>
			)}

			<div className={cn("relative z-10 flex gap-4", compact ? "p-3" : "p-5")}>
				{/* Poster */}
				{posterUrl && (
					<Link
						href={`/title/${card.titleId}`}
						className={cn("shrink-0", compact ? "w-16" : "w-24")}
					>
						<Image
							src={posterUrl}
							alt={card.title}
							width={compact ? 64 : 96}
							height={compact ? 96 : 144}
							className="rounded-lg shadow-md"
						/>
					</Link>
				)}

				{/* Info */}
				<div className="min-w-0 flex-1">
					<div className="flex items-start justify-between gap-2">
						<Link href={`/title/${card.titleId}`} className="group/title">
							<h3
								className={cn(
									"font-heading font-bold text-text-primary transition-colors group-hover/title:text-accent-purple",
									compact ? "text-sm" : "text-lg",
								)}
							>
								{card.title}
							</h3>
						</Link>
						{isWinner && (
							<span className="shrink-0 rounded-full bg-accent-purple/20 px-2 py-0.5 text-xs font-medium text-accent-purple">
								Winner
							</span>
						)}
					</div>

					{/* Meta */}
					<div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-text-muted">
						{card.year && <span>{card.year}</span>}
						{card.mediaType === "tv" && card.episodeCount && <span>{card.episodeCount} eps</span>}
						{card.runtime && <span>{formatRuntime(card.runtime)}</span>}
						{card.score !== null && (
							<span className={cn("font-bold", scoreTierTextClass(getScoreTier(card.score)))}>
								{card.score}%
							</span>
						)}
					</div>

					{/* Genres */}
					{card.genres.length > 0 && !compact && (
						<div className="mt-2 flex flex-wrap gap-1">
							{card.genres.slice(0, 3).map((g) => (
								<span
									key={g}
									className="rounded-full bg-black/[0.04] px-2 py-0.5 text-[10px] text-text-muted"
								>
									{g}
								</span>
							))}
						</div>
					)}

					{/* Pitch */}
					<p
						className={cn(
							"mt-2 italic text-text-secondary",
							compact ? "text-xs line-clamp-2" : "text-sm",
						)}
					>
						"{card.pitch}"
					</p>

					{/* Vibe Tags */}
					{card.vibeTags.length > 0 && !compact && (
						<div className="mt-2 flex flex-wrap gap-1">
							{card.vibeTags.map((tag) => (
								<span
									key={tag}
									className="rounded-full bg-accent-purple/10 px-2 py-0.5 text-[10px] font-medium text-accent-purple"
								>
									{tag}
								</span>
							))}
						</div>
					)}

					{/* Action slot */}
					{children && <div className="mt-3">{children}</div>}
				</div>
			</div>
		</div>
	);
}
