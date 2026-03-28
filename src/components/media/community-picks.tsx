"use client";

import { useEffect, useMemo, useState } from "react";
import { useDiary } from "@/lib/hooks/use-diary";
import type { MediaCard } from "@/types/media";
import { PosterRow } from "./poster-row";

export function CommunityPicks() {
	const { entries, loaded } = useDiary();
	const [allCards, setAllCards] = useState<MediaCard[]>([]);
	const [fetched, setFetched] = useState(false);

	useEffect(() => {
		if (!loaded || fetched) return;

		async function fetchPicks() {
			try {
				const res = await fetch("/api/community-picks");
				if (!res.ok) return;
				const data: { cards: MediaCard[] } = await res.json();
				setAllCards(data.cards);
			} catch {
				// silently fail
			} finally {
				setFetched(true);
			}
		}

		fetchPicks();
	}, [loaded, fetched]);

	// Filter out watched titles at render time so watch history changes are reflected
	const cards = useMemo(() => {
		const watchedIds = new Set(entries.map((e) => e.titleId));
		return allCards.filter((c) => !watchedIds.has(c.id));
	}, [allCards, entries]);

	if (cards.length === 0) return null;

	return <PosterRow title="Community Favorites You're Missing" items={cards} />;
}
