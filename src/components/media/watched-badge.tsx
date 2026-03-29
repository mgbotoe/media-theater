"use client";

import { Check, Play } from "lucide-react";
import { useTvProgressContext } from "@/lib/hooks/tv-progress-context";
import { useDiary } from "@/lib/hooks/use-diary";
import { useTraktProgressBadge } from "@/lib/hooks/use-trakt-progress";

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
	const { getEpisodeCount } = useTvProgressContext();
	const traktProgress = useTraktProgressBadge(titleId, mediaType);

	if (!loaded) return null;

	const inDiary = !!getEntryForTitle(titleId);
	const episodeCount = mediaType === "tv" ? getEpisodeCount(titleId) : 0;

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
