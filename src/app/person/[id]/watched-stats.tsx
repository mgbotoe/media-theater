"use client";

import { Eye } from "lucide-react";
import { useDiary } from "@/lib/hooks/use-diary";

interface WatchedStatsProps {
	creditIds: string[];
	personName: string;
}

export function WatchedStats({ creditIds, personName }: WatchedStatsProps) {
	const { entries, loaded } = useDiary();

	if (!loaded) return null;

	const watchedIds = new Set(entries.map((e) => e.titleId));
	const watchedCount = creditIds.filter((id) => watchedIds.has(id)).length;

	if (watchedCount === 0) return null;

	const percentage = Math.round((watchedCount / creditIds.length) * 100);

	return (
		<div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-accent-teal/20 bg-accent-teal/5 px-3 py-1.5 text-[12px] text-accent-teal">
			<Eye className="h-3.5 w-3.5" />
			You&apos;ve watched {watchedCount} of {creditIds.length} titles ({percentage}%)
		</div>
	);
}
