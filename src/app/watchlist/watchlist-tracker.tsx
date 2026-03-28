"use client";

import { useEffect } from "react";
import { NewBadge } from "@/components/media/new-badge";
import { useListTracking } from "@/lib/hooks/use-list-tracking";

interface WatchlistTrackerProps {
	listId: number;
	titleIds: string[];
	children: React.ReactNode;
}

export function WatchlistTracker({ listId, titleIds, children }: WatchlistTrackerProps) {
	const { loaded, newTitleIds, newCount, isFirstVisit, updateSnapshot } = useListTracking(
		listId,
		titleIds,
	);

	// Update snapshot after user has seen the new items (5 second delay)
	useEffect(() => {
		if (loaded && !isFirstVisit && newCount > 0) {
			const timer = setTimeout(updateSnapshot, 5000);
			return () => clearTimeout(timer);
		}
	}, [loaded, isFirstVisit, newCount, updateSnapshot]);

	return (
		<div>
			{loaded && !isFirstVisit && newCount > 0 && (
				<div className="mb-4 flex items-center gap-2 rounded-lg border border-accent-red/20 bg-accent-red/5 px-4 py-2">
					<NewBadge />
					<span className="text-sm text-text-secondary">
						{newCount} new {newCount === 1 ? "title" : "titles"} since your last visit
					</span>
				</div>
			)}
			{children}
		</div>
	);
}

export function WatchlistNewIndicator({
	titleId,
	newTitleIds,
}: {
	titleId: string;
	newTitleIds: string[];
}) {
	const isNew = newTitleIds.includes(titleId);
	if (!isNew) return null;
	return <NewBadge className="absolute top-2 left-2 z-10" />;
}
