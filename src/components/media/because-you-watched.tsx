"use client";

import { useEffect, useMemo, useState } from "react";
import { useDiary } from "@/lib/hooks/use-diary";
import type { MediaCard } from "@/types/media";
import { FilteredPosterRow } from "./filtered-poster-row";

interface RecommendationRow {
	sourceTitle: string;
	cards: MediaCard[];
}

/**
 * Pick 3 seed titles from the diary, each from a different genre bucket.
 * Within each bucket, pick randomly so the homepage feels fresh on each visit.
 */
function pickDiverseSeeds(
	entries: { titleId: string; title: string; mediaType: "movie" | "tv" }[],
	count: number,
) {
	if (entries.length <= count) return entries;

	// Group entries by their media type as a basic diversity axis,
	// then shuffle within groups and pick round-robin
	const movieEntries = entries.filter((e) => e.mediaType === "movie");
	const tvEntries = entries.filter((e) => e.mediaType === "tv");

	// Shuffle both pools
	shuffle(movieEntries);
	shuffle(tvEntries);

	// Round-robin pick to ensure mix of movies and TV
	const picked: typeof entries = [];
	const pools = [movieEntries, tvEntries].filter((p) => p.length > 0);
	let poolIndex = Math.floor(Math.random() * pools.length);

	while (picked.length < count && pools.some((p) => p.length > 0)) {
		const pool = pools[poolIndex % pools.length];
		if (pool.length > 0) {
			const item = pool.shift()!;
			// Avoid duplicate titles
			if (!picked.some((p) => p.titleId === item.titleId)) {
				picked.push(item);
			}
		}
		poolIndex++;
	}

	// If we still need more, fill from whatever's left
	while (picked.length < count) {
		const remaining = entries.filter((e) => !picked.some((p) => p.titleId === e.titleId));
		if (remaining.length === 0) break;
		picked.push(remaining[Math.floor(Math.random() * remaining.length)]);
	}

	return picked;
}

function shuffle<T>(arr: T[]) {
	for (let i = arr.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[arr[i], arr[j]] = [arr[j], arr[i]];
	}
}

export function BecauseYouWatched() {
	const { entries, loaded } = useDiary();
	const [rows, setRows] = useState<RecommendationRow[]>([]);
	const [fetched, setFetched] = useState(false);

	// Pick seeds once when entries load — memoized so re-renders don't reshuffle
	const seedEntries = useMemo(() => {
		if (!loaded || entries.length === 0) return [];
		return pickDiverseSeeds(entries, 3);
	}, [loaded, entries]);

	useEffect(() => {
		if (seedEntries.length === 0 || fetched) return;

		const seenIds = new Set(entries.map((e) => e.titleId));

		async function fetchRecs() {
			const responses = await Promise.allSettled(
				seedEntries.map(async (entry) => {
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
	}, [seedEntries, entries, fetched]);

	if (rows.length === 0) return null;

	return (
		<>
			{rows.map((row) => (
				<FilteredPosterRow
					key={row.sourceTitle}
					title={`Because You Watched ${row.sourceTitle}`}
					items={row.cards}
					minItems={3}
				/>
			))}
		</>
	);
}
