"use client";

import { Check, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { useDiary } from "@/lib/hooks/use-diary";
import { useTraktProgressBadge } from "@/lib/hooks/use-trakt-progress";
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

function WatchedCheckmark() {
	return (
		<div className="absolute bottom-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-accent-teal shadow-sm">
			<Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />
		</div>
	);
}

interface WatchedBadgeProps {
	titleId: string;
	mediaType: "movie" | "tv";
}

export function WatchedBadge({ titleId, mediaType }: WatchedBadgeProps) {
	const { getEntryForTitle, loaded } = useDiary();
	const episodeCount = useTvProgressCount(titleId, mediaType);
	const traktProgress = useTraktProgressBadge(titleId, mediaType);

	if (!loaded) return null;

	const inDiary = !!getEntryForTitle(titleId);

	// TV + Trakt progress: "X left" or teal checkmark when complete
	if (mediaType === "tv" && traktProgress) {
		const { remaining } = traktProgress;
		if (remaining === 0) {
			return <WatchedCheckmark />;
		}
		const display = remaining > 99 ? "99+" : String(remaining);
		return (
			<div className="absolute bottom-2 right-2 flex h-6 items-center gap-1 rounded-full bg-accent-purple px-2 shadow-sm">
				<span className="text-[10px] font-bold text-white">{display} left</span>
			</div>
		);
	}

	// TV show with local episode progress → "watching" indicator (fallback)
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
		return <WatchedCheckmark />;
	}

	return null;
}
