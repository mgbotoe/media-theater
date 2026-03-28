"use client";

import { useEffect, useMemo, useState } from "react";
import { useDiary } from "@/lib/hooks/use-diary";
import type { MediaCard } from "@/types/media";
import { HomeCardRow } from "./home-card-row";

// Module-level promise cache — survives client navigations, deduplicates in-flight requests
let cachedPromise: Promise<MediaCard[]> | null = null;

function fetchCommunityPicks(): Promise<MediaCard[]> {
	if (cachedPromise) return cachedPromise;
	cachedPromise = fetch("/api/community-picks")
		.then((res) => (res.ok ? (res.json() as Promise<{ cards: MediaCard[] }>) : { cards: [] }))
		.then((data) => data.cards)
		.catch(() => {
			cachedPromise = null; // allow retry on failure
			return [] as MediaCard[];
		});
	return cachedPromise;
}

interface CommunityPicksProps {
	onCardsLoaded?: (cards: MediaCard[]) => void;
}

export function CommunityPicks({ onCardsLoaded }: CommunityPicksProps) {
	const { entries, loaded } = useDiary();
	const [allCards, setAllCards] = useState<MediaCard[]>([]);
	const [fetched, setFetched] = useState(false);

	useEffect(() => {
		if (!loaded || fetched) return;

		fetchCommunityPicks().then((cards) => {
			setAllCards(cards);
			setFetched(true);
			if (cards.length > 0) onCardsLoaded?.(cards);
		});
	}, [loaded, fetched]);

	// Filter out watched titles at render time so watch history changes are reflected
	const cards = useMemo(() => {
		const watchedIds = new Set(entries.map((e) => e.titleId));
		return allCards.filter((c) => !watchedIds.has(c.id));
	}, [allCards, entries]);

	if (cards.length === 0) return null;

	return <HomeCardRow title="Community Favorites You're Missing" items={cards} />;
}
