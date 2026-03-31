"use client";

import { useMemo } from "react";
import { useDiary } from "@/lib/hooks/use-diary";
import type { MediaCard } from "@/types/media";
import { HomeCardRow } from "./home-card-row";

interface CommunityPicksProps {
	initialCards?: MediaCard[];
}

export function CommunityPicks({ initialCards = [] }: CommunityPicksProps) {
	const { entries } = useDiary();

	// Filter out watched titles at render time
	const cards = useMemo(() => {
		const watchedIds = new Set(entries.map((e) => e.titleId));
		return initialCards.filter((c) => !watchedIds.has(c.id));
	}, [initialCards, entries]);

	if (cards.length === 0) return null;

	return <HomeCardRow title="Community Favorites You're Missing" items={cards} />;
}
