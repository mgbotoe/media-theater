"use client";

import { useEffect, useState } from "react";
import { useDiary } from "@/lib/hooks/use-diary";
import type { MediaCard } from "@/types/media";
import { PosterRow } from "./poster-row";

interface RecommendationRow {
	sourceTitle: string;
	cards: MediaCard[];
}

export function BecauseYouWatched() {
	const { entries, loaded } = useDiary();
	const [rows, setRows] = useState<RecommendationRow[]>([]);
	const [fetched, setFetched] = useState(false);

	useEffect(() => {
		if (!loaded || entries.length === 0 || fetched) return;

		const recentEntries = entries.slice(0, 3);
		const seenIds = new Set(entries.map((e) => e.titleId));

		async function fetchRecs() {
			const results: RecommendationRow[] = [];

			for (const entry of recentEntries) {
				try {
					const res = await fetch(`/api/recommendations?slug=${entry.titleId}`);
					if (!res.ok) continue;
					const data: { cards: MediaCard[] } = await res.json();
					const deduped = data.cards.filter(
						(c) => !seenIds.has(c.id) && !results.some((r) => r.cards.some((rc) => rc.id === c.id)),
					);
					if (deduped.length > 0) {
						results.push({ sourceTitle: entry.title, cards: deduped });
					}
				} catch {
					// skip failed fetches
				}
			}

			setRows(results);
			setFetched(true);
		}

		fetchRecs();
	}, [loaded, entries, fetched]);

	if (rows.length === 0) return null;

	return (
		<>
			{rows.map((row) => (
				<PosterRow
					key={row.sourceTitle}
					title={`Because You Watched ${row.sourceTitle}`}
					items={row.cards}
				/>
			))}
		</>
	);
}
