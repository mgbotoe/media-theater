"use client";

import { useCallback, useState } from "react";
import { RdProvider } from "@/lib/hooks/rd-context";
import { useRdAvailability } from "@/lib/hooks/use-rd-availability";
import type { MediaCard } from "@/types/media";
import { BecauseYouWatched } from "./because-you-watched";
import { CommunityPicks } from "./community-picks";
import { RecentlyWatched } from "./recently-watched";

/**
 * Client boundary for personalized homepage sections.
 * Collects client-fetched cards and runs its own RD availability check.
 */
export function HomePersonalized() {
	const [dynamicItems, setDynamicItems] = useState<MediaCard[]>([]);

	const registerCards = useCallback((cards: MediaCard[]) => {
		setDynamicItems((prev) => {
			const seen = new Set(prev.map((i) => i.id));
			const fresh = cards.filter((c) => !seen.has(c.id));
			return fresh.length > 0 ? [...prev, ...fresh] : prev;
		});
	}, []);

	const { available } = useRdAvailability(dynamicItems, dynamicItems.length > 0);

	return (
		<RdProvider available={available}>
			<div className="space-y-10">
				<RecentlyWatched />
				<BecauseYouWatched onCardsLoaded={registerCards} />
				<CommunityPicks onCardsLoaded={registerCards} />
			</div>
		</RdProvider>
	);
}
