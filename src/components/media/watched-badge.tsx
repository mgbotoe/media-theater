"use client";

import { Check, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { useDiary } from "@/lib/hooks/use-diary";
import type { TvProgress } from "@/lib/hooks/use-tv-progress";

const TV_PROGRESS_KEY = "cinevault-tv-progress";

function useTvProgressCount(titleId: string, mediaType: "movie" | "tv") {
	const [count, setCount] = useState(0);

	useEffect(() => {
		if (mediaType !== "tv") return;
		try {
			const raw = localStorage.getItem(TV_PROGRESS_KEY);
			if (!raw) return;
			const data = JSON.parse(raw) as Record<string, TvProgress>;
			const show = data[titleId];
			if (show) {
				const active = show.episodes.filter((e) => !(e as { deletedAt?: number | null }).deletedAt);
				setCount(active.length);
			}
		} catch {
			// ignore
		}
	}, [titleId, mediaType]);

	return count;
}

interface WatchedBadgeProps {
	titleId: string;
	mediaType: "movie" | "tv";
}

export function WatchedBadge({ titleId, mediaType }: WatchedBadgeProps) {
	const { getEntryForTitle, loaded } = useDiary();
	const episodeCount = useTvProgressCount(titleId, mediaType);

	if (!loaded) return null;

	const inDiary = !!getEntryForTitle(titleId);

	// TV show with episode progress → "watching" indicator
	if (mediaType === "tv" && episodeCount > 0) {
		return (
			<div className="absolute bottom-2 right-2 flex h-6 items-center gap-1 rounded-full bg-accent-purple px-2 shadow-sm">
				<Play className="h-3 w-3 fill-white text-white" />
				<span className="text-[10px] font-bold text-white">{episodeCount}</span>
			</div>
		);
	}

	// Movie in diary → watched checkmark
	if (inDiary && mediaType === "movie") {
		return (
			<div className="absolute bottom-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-accent-teal shadow-sm">
				<Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />
			</div>
		);
	}

	return null;
}
