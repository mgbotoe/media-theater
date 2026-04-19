"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTraktProgressContext } from "@/lib/hooks/trakt-progress-context";
import { useDiary } from "@/lib/hooks/use-diary";
import type { MediaCard } from "@/types/media";
import { HomeCardRow } from "./home-card-row";

interface RecommendationRow {
	sourceId: string;
	sourceTitle: string;
	cards: MediaCard[];
}

// Module-level cache — keyed by joined seed IDs, survives client navigations.
// Bounded to 5 entries to prevent unbounded memory growth.
const ROW_CACHE_MAX = 5;
const rowCache = new Map<string, RecommendationRow[]>();

function setRowCache(key: string, value: RecommendationRow[]) {
	if (rowCache.size >= ROW_CACHE_MAX && !rowCache.has(key)) {
		// Evict oldest entry (first key in insertion order)
		const oldest = rowCache.keys().next().value;
		if (oldest !== undefined) rowCache.delete(oldest);
	}
	rowCache.set(key, value);
}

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

function shuffle<T>(arr: T[], rand: () => number) {
	for (let i = arr.length - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[arr[i], arr[j]] = [arr[j], arr[i]];
	}
}

/**
 * Get recent unique titles from diary, preferring last 30 days.
 * Falls back to 90 days if fewer than 10 unique titles in 30 days.
 */
function getRecentUniqueEntries(
	entries: { titleId: string; title: string; mediaType: "movie" | "tv"; watchedAt: string }[],
) {
	const now = Date.now();
	const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
	const NINETY_DAYS = 90 * 24 * 60 * 60 * 1000;

	// Deduplicate by titleId, keep most recent
	const seen = new Set<string>();
	const unique: typeof entries = [];
	const sorted = [...entries].sort(
		(a, b) => new Date(b.watchedAt).getTime() - new Date(a.watchedAt).getTime(),
	);
	for (const e of sorted) {
		if (seen.has(e.titleId)) continue;
		seen.add(e.titleId);
		unique.push(e);
	}

	// Try 30 days first
	const cutoff30 = now - THIRTY_DAYS;
	const recent30 = unique.filter((e) => new Date(e.watchedAt).getTime() > cutoff30);
	if (recent30.length >= 10) return recent30;

	// Fall back to 90 days
	const cutoff90 = now - NINETY_DAYS;
	const recent90 = unique.filter((e) => new Date(e.watchedAt).getTime() > cutoff90);
	if (recent90.length >= 10) return recent90;

	// Fall back to all unique (already sorted by recency)
	return unique.slice(0, 50);
}

/**
 * Pick diverse seeds from recent watches.
 * Alternates between movie/TV pools for variety.
 */
function pickDiverseSeeds(
	entries: { titleId: string; title: string; mediaType: "movie" | "tv"; watchedAt: string }[],
	count: number,
) {
	const recent = getRecentUniqueEntries(entries);
	if (recent.length <= count) return recent;

	const hourlySeed = Math.floor(Date.now() / 3600000);
	const rand = seededRandom(hourlySeed);

	const movieEntries = recent.filter((e) => e.mediaType === "movie");
	const tvEntries = recent.filter((e) => e.mediaType === "tv");

	shuffle(movieEntries, rand);
	shuffle(tvEntries, rand);

	const picked: typeof recent = [];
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

	// Fill remaining from any pool
	while (picked.length < count) {
		const remaining = recent.filter((e) => !picked.some((p) => p.titleId === e.titleId));
		if (remaining.length === 0) break;
		picked.push(remaining[Math.floor(rand() * remaining.length)]);
	}

	return picked;
}

interface BecauseYouWatchedProps {
	onCardsLoaded?: (cards: MediaCard[]) => void;
}

export function BecauseYouWatched({ onCardsLoaded }: BecauseYouWatchedProps) {
	const { entries, loaded } = useDiary();
	const { getCompletedShowIds } = useTraktProgressContext();
	const [rows, setRows] = useState<RecommendationRow[]>([]);
	const [fetchedKey, setFetchedKey] = useState("");
	const [dismissed, setDismissed] = useState<Set<string>>(new Set());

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
		if (seedEntries.length === 0 || fetchedKey === cacheKey) return;

		// Check module-level cache
		const cached = rowCache.get(cacheKey);
		if (cached) {
			setRows(cached);
			setFetchedKey(cacheKey);
			const allCards = cached.flatMap((r) => r.cards);
			if (allCards.length > 0) onCardsLoaded?.(allCards);
			return;
		}

		// Movies: filter all watched. TV: filter only fully completed shows.
		const watchedMovieIds = new Set(
			entries.filter((e) => e.mediaType === "movie").map((e) => e.titleId),
		);
		const completedShowIds = getCompletedShowIds();
		const seenIds = new Set([...watchedMovieIds, ...completedShowIds]);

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
			for (let idx = 0; idx < responses.length; idx++) {
				const response = responses[idx];
				if (response.status !== "fulfilled" || !response.value) continue;
				const { sourceTitle, cards } = response.value;
				const deduped = cards.filter((c) => !seenIds.has(c.id) && !allUsedIds.has(c.id));
				for (const c of deduped) allUsedIds.add(c.id);
				if (deduped.length > 0) {
					results.push({ sourceId: seedEntries[idx].titleId, sourceTitle, cards: deduped });
				}
			}

			setRowCache(cacheKey, results);
			setRows(results);
			setFetchedKey(cacheKey);
			const allCards = results.flatMap((r) => r.cards);
			if (allCards.length > 0) onCardsLoaded?.(allCards);
		}

		fetchRecs();
	}, [seedEntries, entries, fetchedKey, cacheKey, getCompletedShowIds, onCardsLoaded]);

	const handleDismiss = useCallback((titleId: string) => {
		setDismissed((prev) => {
			const next = new Set(prev);
			next.add(titleId);
			return next;
		});
	}, []);

	// Filter out dismissed cards
	const visibleRows = useMemo(
		() =>
			rows
				.map((row) => ({
					...row,
					cards: row.cards.filter((c) => !dismissed.has(c.id)),
				}))
				.filter((row) => row.cards.length >= 3),
		[rows, dismissed],
	);

	if (visibleRows.length === 0) return null;

	return (
		<>
			{visibleRows.map((row) => (
				<HomeCardRow
					key={row.sourceId}
					eyebrow="Because you watched"
					title={row.sourceTitle || "a recent watch"}
					items={row.cards}
					onDismiss={handleDismiss}
				/>
			))}
		</>
	);
}
