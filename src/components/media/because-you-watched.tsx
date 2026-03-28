"use client";

import { useEffect, useMemo, useState } from "react";
import { useDiary } from "@/lib/hooks/use-diary";
import type { MediaCard } from "@/types/media";
import { HomeCardRow } from "./home-card-row";

interface RecommendationRow {
	sourceTitle: string;
	cards: MediaCard[];
}

// Module-level cache — keyed by joined seed IDs, survives client navigations
const rowCache = new Map<string, RecommendationRow[]>();

/**
 * Seeded PRNG — deterministic within an hour so cache key is stable,
 * rotates hourly so recommendations feel fresh across sessions.
 */
function seededRandom(seed: number): () => number {
	let s = seed;
	return () => {
		s = (s * 1664525 + 1013904223) & 0x7fffffff;
		return s / 0x7fffffff;
	};
}

/**
 * Pick 3 seed titles from the diary, each from a different genre bucket.
 * Uses hourly seed for deterministic selection within a session.
 */
function pickDiverseSeeds(
	entries: { titleId: string; title: string; mediaType: "movie" | "tv" }[],
	count: number,
) {
	if (entries.length <= count) return entries;

	const hourlySeed = Math.floor(Date.now() / 3600000);
	const rand = seededRandom(hourlySeed);

	const movieEntries = entries.filter((e) => e.mediaType === "movie");
	const tvEntries = entries.filter((e) => e.mediaType === "tv");

	shuffle(movieEntries, rand);
	shuffle(tvEntries, rand);

	const picked: typeof entries = [];
	const pools = [movieEntries, tvEntries].filter((p) => p.length > 0);
	let poolIndex = Math.floor(rand() * pools.length);

	while (picked.length < count && pools.some((p) => p.length > 0)) {
		const pool = pools[poolIndex % pools.length];
		if (pool.length > 0) {
			const item = pool.shift()!;
			if (!picked.some((p) => p.titleId === item.titleId)) {
				picked.push(item);
			}
		}
		poolIndex++;
	}

	while (picked.length < count) {
		const remaining = entries.filter((e) => !picked.some((p) => p.titleId === e.titleId));
		if (remaining.length === 0) break;
		picked.push(remaining[Math.floor(rand() * remaining.length)]);
	}

	return picked;
}

function shuffle<T>(arr: T[], rand: () => number) {
	for (let i = arr.length - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[arr[i], arr[j]] = [arr[j], arr[i]];
	}
}

interface BecauseYouWatchedProps {
	onCardsLoaded?: (cards: MediaCard[]) => void;
}

export function BecauseYouWatched({ onCardsLoaded }: BecauseYouWatchedProps) {
	const { entries, loaded } = useDiary();
	const [rows, setRows] = useState<RecommendationRow[]>([]);
	const [fetched, setFetched] = useState(false);

	const seedEntries = useMemo(() => {
		if (!loaded || entries.length === 0) return [];
		return pickDiverseSeeds(entries, 3);
	}, [loaded, entries]);

	const cacheKey = useMemo(
		() =>
			seedEntries
				.map((e) => e.titleId)
				.sort()
				.join(","),
		[seedEntries],
	);

	useEffect(() => {
		if (seedEntries.length === 0 || fetched) return;

		// Check module-level cache
		const cached = rowCache.get(cacheKey);
		if (cached) {
			setRows(cached);
			setFetched(true);
			const allCards = cached.flatMap((r) => r.cards);
			if (allCards.length > 0) onCardsLoaded?.(allCards);
			return;
		}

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

			rowCache.set(cacheKey, results);
			setRows(results);
			setFetched(true);
			const allCards = results.flatMap((r) => r.cards);
			if (allCards.length > 0) onCardsLoaded?.(allCards);
		}

		fetchRecs();
	}, [seedEntries, entries, fetched, cacheKey]);

	if (rows.length === 0) return null;

	return (
		<>
			{rows.map((row) =>
				row.cards.length >= 3 ? (
					<HomeCardRow
						key={row.sourceTitle}
						title={`Because You Watched ${row.sourceTitle}`}
						items={row.cards}
					/>
				) : null,
			)}
		</>
	);
}
