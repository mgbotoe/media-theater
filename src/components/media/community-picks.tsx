"use client";

import { useMemo } from "react";
import { useTraktProgressContext } from "@/lib/hooks/trakt-progress-context";
import { useDiary } from "@/lib/hooks/use-diary";
import { buildWatchedContext, shouldHideForDiscovery } from "@/lib/watched-filter";
import type { MediaCard } from "@/types/media";
import { HomeCardRow } from "./home-card-row";

interface CommunityPicksProps {
	initialCards?: MediaCard[];
}

export function CommunityPicks({ initialCards = [] }: CommunityPicksProps) {
	const { entries } = useDiary();
	const { getCompletedShowIds } = useTraktProgressContext();

	// Filter out watched titles per canonical rules — movies on any diary entry,
	// TV only when Trakt-completed. Previously used a flat watchedIds set which
	// over-filtered partial TV watches.
	const cards = useMemo(() => {
		const ctx = buildWatchedContext(entries, getCompletedShowIds());
		return initialCards.filter((c) => !shouldHideForDiscovery(c, ctx));
	}, [initialCards, entries, getCompletedShowIds]);

	if (cards.length === 0) return null;

	return <HomeCardRow title="Community Favorites You're Missing" items={cards} />;
}
