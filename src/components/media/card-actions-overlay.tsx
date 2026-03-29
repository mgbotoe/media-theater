"use client";

import { ArrowRight, Check, RefreshCw, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { useDiary } from "@/lib/hooks/use-diary";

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
 * Shows contextual actions based on watched state.
 * Desktop: hover. Mobile: tap (toggles).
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

	const isWatched = !!getEntryForTitle(titleId);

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

	return (
		<div className="absolute inset-0 z-10 flex items-center justify-center gap-3 bg-black/50 opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100">
			{/* Success flash */}
			{justMarked && (
				<div className="absolute inset-0 flex items-center justify-center bg-accent-teal/20">
					<Check className="h-8 w-8 text-accent-teal" strokeWidth={3} />
				</div>
			)}

			{!justMarked && (
				<>
					{/* Primary action */}
					{isWatched ? (
						<OverlayButton
							icon={<RefreshCw className="h-4 w-4" />}
							label="Watch Again"
							onClick={handleMarkWatched}
						/>
					) : (
						<OverlayButton
							icon={<Check className="h-4 w-4" />}
							label="Watched"
							onClick={handleMarkWatched}
						/>
					)}

					{/* Details */}
					<OverlayButton
						icon={<ArrowRight className="h-4 w-4" />}
						label="Details"
						onClick={handleDetails}
					/>

					{/* Dismiss — only in recommendation rows */}
					{onDismiss && (
						<OverlayButton icon={<X className="h-4 w-4" />} label="Hide" onClick={handleDismiss} />
					)}
				</>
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
			<div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors duration-150 hover:bg-white/25">
				{icon}
			</div>
			<span className="text-[10px] font-medium text-white/80">{label}</span>
		</button>
	);
}
