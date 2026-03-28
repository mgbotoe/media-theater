"use client";

import { useEffect, useState } from "react";
import { useDiary } from "@/lib/hooks/use-diary";
import type { MediaCard } from "@/types/media";
import { PosterRow } from "./poster-row";

export function CommunityPicks() {
	const { entries, loaded } = useDiary();
	const [cards, setCards] = useState<MediaCard[]>([]);
	const [fetched, setFetched] = useState(false);

	useEffect(() => {
		if (!loaded || fetched) return;

		async function fetchPicks() {
			try {
				const res = await fetch("/api/community-picks");
				if (!res.ok) return;
				const data: { cards: MediaCard[] } = await res.json();

				// Filter out titles already in diary
				const watchedIds = new Set(entries.map((e) => e.titleId));
				const filtered = data.cards.filter((c) => !watchedIds.has(c.id));
				setCards(filtered);
			} catch {
				// silently fail
			} finally {
				setFetched(true);
			}
		}

		fetchPicks();
	}, [loaded, entries, fetched]);

	if (cards.length === 0) return null;

	return <PosterRow title="Community Favorites You're Missing" items={cards} />;
}
