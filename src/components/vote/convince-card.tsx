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
				"group/card relative overflow-hidden border transition-all duration-300",
				isWinner ? "border-rule" : "border-rule hover:border-brand/40",
				isWinner && "bg-brand/5",
			)}
			style={{ borderRadius: 0 }}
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
					<div className="absolute inset-0 bg-gradient-to-t from-panel via-panel/80 to-transparent" />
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
							className="border border-rule"
							style={{ borderRadius: 0 }}
						/>
					</Link>
				)}

				{/* Info */}
				<div className="min-w-0 flex-1">
					<div className="flex items-start justify-between gap-2">
						<Link href={`/title/${card.titleId}`} className="group/title">
							<h3
								className={cn(
									"font-heading font-bold text-ink transition-colors group-hover/title:text-brand-ink",
									compact ? "text-sm" : "text-lg",
								)}
							>
								{card.title}
							</h3>
						</Link>
						{isWinner && (
							<span
								className="shrink-0 border border-brand/40 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-brand-ink"
								style={{ borderRadius: "2px" }}
							>
								Winner
							</span>
						)}
					</div>

					{/* Meta */}
					<div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-faint">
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
									className="border border-rule px-2 py-0.5 text-[10px] font-mono uppercase tracking-[0.14em] text-ink-faint"
									style={{ borderRadius: "2px" }}
								>
									{g}
								</span>
							))}
						</div>
					)}

					{/* Pitch */}
					<p
						className={cn("mt-2 italic text-ink-dim", compact ? "text-xs line-clamp-2" : "text-sm")}
					>
						"{card.pitch}"
					</p>

					{/* Vibe Tags */}
					{card.vibeTags.length > 0 && !compact && (
						<div className="mt-2 flex flex-wrap gap-1">
							{card.vibeTags.map((tag) => (
								<span
									key={tag}
									className="border border-rule px-2 py-0.5 text-[10px] font-mono uppercase tracking-[0.14em] text-brand-ink"
									style={{ borderRadius: "2px" }}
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
