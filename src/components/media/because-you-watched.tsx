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
			const responses = await Promise.allSettled(
				recentEntries.map(async (entry) => {
					const res = await fetch(`/api/recommendations?slug=${entry.titleId}`);
					if (!res.ok) return null;
					const data: { cards: MediaCard[] } = await res.json();
					return { sourceTitle: entry.title, cards: data.cards };
				}),
			);

			const results: RecommendationRow[] = [];
			const allUsedIds = new Set<string>();
			for (const response of responses) {
				if (response.status !== "fulfilled" || !response.value) continue;
				const { sourceTitle, cards } = response.value;
				const deduped = cards.filter((c) => !seenIds.has(c.id) && !allUsedIds.has(c.id));
				for (const c of deduped) allUsedIds.add(c.id);
				if (deduped.length > 0) {
					results.push({ sourceTitle, cards: deduped });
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
