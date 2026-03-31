"use client";

import { ArrowRight, Check, RefreshCw, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { useDiary } from "@/lib/hooks/use-diary";
import { EMOJI_RATINGS } from "@/lib/ratings";

interface CardActionsOverlayProps {
	titleId: string;
	title: string;
	posterPath: string | null;
	mediaType: "movie" | "tv";
	year: number | null;
	/** Called when user dismisses from recommendations */
	onDismiss?: () => void;
}

/**
 * Frosted hover overlay with quick-action buttons on poster cards.
 * Unwatched: "Mark Watched" + "Details" (+ "Hide" in BYW rows).
 * Watched: emoji quick-rate row + "Details".
 */
export function CardActionsOverlay({
	titleId,
	title,
	posterPath,
	mediaType,
	year,
	onDismiss,
}: CardActionsOverlayProps) {
	const router = useRouter();
	const { getEntryForTitle, addEntry } = useDiary();
	const [justMarked, setJustMarked] = useState(false);
	const [justRated, setJustRated] = useState(false);

	const existingEntry = getEntryForTitle(titleId);
	const isWatched = !!existingEntry;

	const handleMarkWatched = useCallback(
		(e: React.MouseEvent) => {
			e.preventDefault();
			e.stopPropagation();
			addEntry({
				titleId,
				title,
				posterPath,
				mediaType,
				year,
				watchedAt: new Date().toISOString(),
				rating: "",
				notes: "",
			});
			setJustMarked(true);
			setTimeout(() => setJustMarked(false), 1200);
		},
		[titleId, title, posterPath, mediaType, year, addEntry],
	);

	const handleQuickRate = useCallback(
		(e: React.MouseEvent, emoji: string) => {
			e.preventDefault();
			e.stopPropagation();
			// Add a new diary entry with the rating (logs as a rewatch with rating)
			addEntry({
				titleId,
				title,
				posterPath,
				mediaType,
				year,
				watchedAt: new Date().toISOString(),
				rating: emoji,
				notes: "",
			});
			setJustRated(true);
			setTimeout(() => setJustRated(false), 1200);
		},
		[titleId, title, posterPath, mediaType, year, addEntry],
	);

	const handleDetails = useCallback(
		(e: React.MouseEvent) => {
			e.preventDefault();
			e.stopPropagation();
			router.push(`/title/${titleId}`);
		},
		[titleId, router],
	);

	const handleDismiss = useCallback(
		(e: React.MouseEvent) => {
			e.preventDefault();
			e.stopPropagation();
			onDismiss?.();
		},
		[onDismiss],
	);

	const showSuccess = justMarked || justRated;

	return (
		<div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/50 opacity-0 backdrop-blur-sm transition-opacity duration-200 [@media(hover:hover)]:group-hover:opacity-100">
			{/* Success flash */}
			{showSuccess && (
				<div className="absolute inset-0 flex items-center justify-center bg-accent-teal/20">
					<Check className="h-8 w-8 text-accent-teal" strokeWidth={3} />
				</div>
			)}

			{!showSuccess && isWatched && (
				<>
					{/* Quick-rate emoji row */}
					<div className="flex gap-1.5">
						{EMOJI_RATINGS.slice(0, 5).map((r) => (
							<button
								key={r.emoji}
								type="button"
								onClick={(e) => handleQuickRate(e, r.emoji)}
								className={`flex h-8 w-8 items-center justify-center rounded-full text-base transition-all duration-150 hover:scale-125 ${
									existingEntry?.rating === r.emoji
										? "bg-black/50 ring-2 ring-accent-teal"
										: "bg-black/30 hover:bg-black/50"
								}`}
								title={r.label}
							>
								{r.emoji}
							</button>
						))}
					</div>

					{/* Action buttons row */}
					<div className="flex gap-3">
						<OverlayButton
							icon={<RefreshCw className="h-4 w-4" />}
							label="Rewatch"
							onClick={handleMarkWatched}
						/>
						<OverlayButton
							icon={<ArrowRight className="h-4 w-4" />}
							label="Details"
							onClick={handleDetails}
						/>
						{onDismiss && (
							<OverlayButton
								icon={<X className="h-4 w-4" />}
								label="Hide"
								onClick={handleDismiss}
							/>
						)}
					</div>
				</>
			)}

			{!showSuccess && !isWatched && (
				<div className="flex gap-3">
					<OverlayButton
						icon={<Check className="h-4 w-4" />}
						label="Watched"
						onClick={handleMarkWatched}
					/>
					<OverlayButton
						icon={<ArrowRight className="h-4 w-4" />}
						label="Details"
						onClick={handleDetails}
					/>
					{onDismiss && (
						<OverlayButton icon={<X className="h-4 w-4" />} label="Hide" onClick={handleDismiss} />
					)}
				</div>
			)}
		</div>
	);
}

function OverlayButton({
	icon,
	label,
	onClick,
}: {
	icon: React.ReactNode;
	label: string;
	onClick: (e: React.MouseEvent) => void;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			className="flex flex-col items-center gap-1 transition-transform duration-150 hover:scale-110"
		>
			<div className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white transition-colors duration-150 hover:bg-black/60">
				{icon}
			</div>
			<span className="text-[10px] font-medium text-white drop-shadow-sm">{label}</span>
		</button>
	);
}
