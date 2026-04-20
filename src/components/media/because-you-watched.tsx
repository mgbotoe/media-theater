"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { DiaryPattern, DiaryPatternsResponse } from "@/app/api/diary-patterns/route";
import {
	extractCompletedShows,
	extractRecentForPatterns,
	extractRewatches,
} from "@/lib/diary-signals";
import { useTraktProgressContext } from "@/lib/hooks/trakt-progress-context";
import { useDiary } from "@/lib/hooks/use-diary";
import { buildWatchedContext, shouldHideForDiscovery } from "@/lib/watched-filter";
import type { MediaCard } from "@/types/media";
import { HomeCardRow } from "./home-card-row";

const MIN_CARDS = 3;
const MAX_ROWS = 4;
const ROW_CACHE_MAX = 5;

interface SignalRow {
	key: string;
	eyebrow: string;
	title: string;
	cards: MediaCard[];
}

// Module-level cache keyed by signal fingerprint — survives client navigations.
// Bounded to ROW_CACHE_MAX entries.
const rowCache = new Map<string, SignalRow[]>();

function setRowCache(key: string, value: SignalRow[]) {
	if (rowCache.size >= ROW_CACHE_MAX && !rowCache.has(key)) {
		const oldest = rowCache.keys().next().value;
		if (oldest !== undefined) rowCache.delete(oldest);
	}
	rowCache.set(key, value);
}

function patternEyebrow(p: DiaryPattern): string {
	switch (p.type) {
		case "director":
			return "BECAUSE YOU'RE ON A";
		case "actor":
			return "BECAUSE YOU KEEP CHOOSING";
		case "genre":
			return "BECAUSE YOU'VE BEEN ON A";
		case "studio":
			return "BECAUSE OF YOUR";
	}
}

function patternTitle(p: DiaryPattern): string {
	switch (p.type) {
		case "director": {
			// "{LastName} streak." — last word of the name
			const lastName = p.name.split(" ").at(-1) ?? p.name;
			return `${lastName} streak.`;
		}
		case "actor":
			return `${p.name}.`;
		case "genre":
			return `${p.name} kick.`;
		case "studio":
			return `${p.name} run.`;
	}
}

interface BecauseYouWatchedProps {
	onCardsLoaded?: (cards: MediaCard[]) => void;
}

export function BecauseYouWatched({ onCardsLoaded }: BecauseYouWatchedProps) {
	const { entries, fullLoaded, fetchFullEntries } = useDiary();
	const { getCompletedShowIds } = useTraktProgressContext();
	const [rows, setRows] = useState<SignalRow[]>([]);
	const [fetchedKey, setFetchedKey] = useState("");
	const [dismissed, setDismissed] = useState<Set<string>>(new Set());

	// Ensure full entries are loaded — patterns need watchedAt which skeletons lack.
	// Rewatches and completed TV work on id-only data, but we trigger eagerly so
	// the pattern row doesn't arrive late.
	useEffect(() => {
		fetchFullEntries().catch(() => {});
	}, [fetchFullEntries]);

	const completedShowIds = useMemo(() => getCompletedShowIds(), [getCompletedShowIds]);

	// Signal extraction — pure, client-side
	const rewatches = useMemo(() => extractRewatches(entries), [entries]);
	const completedShows = useMemo(
		() => extractCompletedShows(completedShowIds, entries),
		[completedShowIds, entries],
	);
	const recentForPatterns = useMemo(
		// Only meaningful once full entries (with watchedAt) are loaded
		() => (fullLoaded ? extractRecentForPatterns(entries) : []),
		[fullLoaded, entries],
	);

	// Fingerprint: changes when signals change, driving cache miss
	const cacheKey = useMemo(() => {
		const rewatch = rewatches
			.slice(0, 4)
			.map((r) => r.titleId)
			.join(",");
		const completed = completedShows
			.slice(0, 4)
			.map((s) => s.titleId)
			.join(",");
		const patternSlugs = recentForPatterns.map((e) => e.titleId).join(",");
		return `${rewatch}|${completed}|${patternSlugs}`;
	}, [rewatches, completedShows, recentForPatterns]);

	const watchedCtx = useMemo(
		() => buildWatchedContext(entries, completedShowIds),
		[entries, completedShowIds],
	);

	useEffect(() => {
		// Wait until we have at least id-level data
		if (entries.length === 0) return;
		// Don't re-fetch if fingerprint unchanged
		if (fetchedKey === cacheKey) return;

		const cached = rowCache.get(cacheKey);
		if (cached) {
			setRows(cached);
			setFetchedKey(cacheKey);
			const allCards = cached.flatMap((r) => r.cards);
			if (allCards.length > 0) onCardsLoaded?.(allCards);
			return;
		}

		async function fetchAllSignals() {
			const pending: Promise<SignalRow | null>[] = [];
			const globalUsedIds = new Set<string>();

			// Helper: fetch cards, dedupe against global set, filter watched
			async function resolveCards(
				fetcher: () => Promise<{ cards: MediaCard[] }>,
			): Promise<MediaCard[]> {
				try {
					const { cards } = await fetcher();
					const filtered = cards.filter(
						(c) => !shouldHideForDiscovery(c, watchedCtx) && !globalUsedIds.has(c.id),
					);
					for (const c of filtered) globalUsedIds.add(c.id);
					return filtered;
				} catch {
					return [];
				}
			}

			// 1. Rewatch rows — cap fetches at MAX_ROWS (only that many can render).
			// Without this cap users with many rewatches fire 50+ parallel requests
			// and hit rate limits (429 cascade observed on home page load).
			for (const rw of rewatches.slice(0, MAX_ROWS)) {
				pending.push(
					(async (): Promise<SignalRow | null> => {
						const cards = await resolveCards(() =>
							fetch(`/api/recommendations?slug=${rw.titleId}`).then(
								(r) => r.json() as Promise<{ cards: MediaCard[] }>,
							),
						);
						if (cards.length < MIN_CARDS) return null;
						return {
							key: `rewatch-${rw.titleId}`,
							eyebrow: "BECAUSE YOU LOVED",
							title: rw.title,
							cards,
						};
					})(),
				);
			}

			// 2. Completed TV rows — same cap. Completed TV was the 429 trigger
			// (users with 50+ completed shows via Trakt fired that many requests).
			for (const show of completedShows.slice(0, MAX_ROWS)) {
				pending.push(
					(async (): Promise<SignalRow | null> => {
						const cards = await resolveCards(() =>
							fetch(`/api/recommendations?slug=${show.titleId}`).then(
								(r) => r.json() as Promise<{ cards: MediaCard[] }>,
							),
						);
						if (cards.length < MIN_CARDS) return null;
						return {
							key: `completed-${show.titleId}`,
							eyebrow: "BECAUSE YOU FINISHED",
							title: show.title,
							cards,
						};
					})(),
				);
			}

			// 3. Pattern rows — fetch patterns endpoint, then one discover call per pattern
			if (recentForPatterns.length > 0) {
				pending.push(
					(async (): Promise<SignalRow | null> => {
						let patternsData: DiaryPatternsResponse;
						try {
							const res = await fetch("/api/diary-patterns", {
								method: "POST",
								headers: { "Content-Type": "application/json" },
								body: JSON.stringify({ titleIds: recentForPatterns.map((e) => e.titleId) }),
							});
							if (!res.ok) return null;
							patternsData = (await res.json()) as DiaryPatternsResponse;
						} catch {
							return null;
						}

						// Try each pattern in confidence order until we get MIN_CARDS
						for (const pattern of patternsData.patterns) {
							const params = new URLSearchParams({ pattern: pattern.type, id: String(pattern.id) });
							if (pattern.type === "genre") {
								// Default to movie; TV genre discover is separate
								params.set("mediaType", "movie");
							}
							const cards = await resolveCards(() =>
								fetch(`/api/recommendations?${params}`).then(
									(r) => r.json() as Promise<{ cards: MediaCard[] }>,
								),
							);
							if (cards.length < MIN_CARDS) continue;
							return {
								key: `pattern-${pattern.type}-${pattern.id}`,
								eyebrow: patternEyebrow(pattern),
								title: patternTitle(pattern),
								cards,
							};
						}
						return null;
					})(),
				);
			}

			const settled = await Promise.allSettled(pending);
			const allRows = settled
				.map((r) => (r.status === "fulfilled" ? r.value : null))
				.filter((r): r is SignalRow => r !== null);

			// Per-type quotas enforce variety — without this, users with lots of
			// rewatches only ever see 'Because you loved' rows (completed-TV +
			// pattern signals get squeezed out by the slice).
			// Pattern row is reserved as slot 0 so the MAX_ROWS slice never evicts it.
			// Without this guarantee: 2 rewatch + 2 completed fills the 4-slot quota
			// before the pattern row is appended, making it invisible even when it
			// successfully builds. Slot ordering: pattern first, then rewatch, then
			// completed — variety is more important than recency-ordering within the budget.
			const rewatchRows = allRows.filter((r) => r.key.startsWith("rewatch-")).slice(0, 2);
			const completedRows = allRows.filter((r) => r.key.startsWith("completed-")).slice(0, 2);
			const patternRows = allRows.filter((r) => r.key.startsWith("pattern-")).slice(0, 1);
			const resolved = [...patternRows, ...rewatchRows, ...completedRows].slice(0, MAX_ROWS);

			setRowCache(cacheKey, resolved);
			setRows(resolved);
			setFetchedKey(cacheKey);
			const allCards = resolved.flatMap((r) => r.cards);
			if (allCards.length > 0) onCardsLoaded?.(allCards);
		}

		fetchAllSignals();
	}, [
		entries,
		rewatches,
		completedShows,
		recentForPatterns,
		fetchedKey,
		cacheKey,
		watchedCtx,
		onCardsLoaded,
	]);

	const handleDismiss = useCallback((titleId: string) => {
		setDismissed((prev) => {
			const next = new Set(prev);
			next.add(titleId);
			return next;
		});
	}, []);

	const visibleRows = useMemo(
		() =>
			rows
				.map((row) => ({
					...row,
					cards: row.cards.filter((c) => !dismissed.has(c.id)),
				}))
				.filter((row) => row.cards.length >= MIN_CARDS),
		[rows, dismissed],
	);

	if (visibleRows.length === 0) return null;

	return (
		<>
			{visibleRows.map((row) => (
				<HomeCardRow
					key={row.key}
					eyebrow={row.eyebrow}
					title={row.title}
					items={row.cards}
					onDismiss={handleDismiss}
				/>
			))}
		</>
	);
}
