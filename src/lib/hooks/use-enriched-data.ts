"use client";

import { useEffect, useMemo, useState } from "react";
import type { EnrichedDiaryEntry } from "@/app/api/stats/enrich/route";
import type { DiaryEntry } from "@/lib/hooks/use-diary";

const CACHE_KEY = "cinevault-enriched-cache";

interface CachedEnrichment {
	key: string;
	data: EnrichedDiaryEntry[];
}

function readCache(key: string): EnrichedDiaryEntry[] | null {
	try {
		const raw = sessionStorage.getItem(CACHE_KEY);
		if (!raw) return null;
		const cached = JSON.parse(raw) as CachedEnrichment;
		return cached.key === key ? cached.data : null;
	} catch {
		return null;
	}
}

function writeCache(key: string, data: EnrichedDiaryEntry[]) {
	try {
		sessionStorage.setItem(CACHE_KEY, JSON.stringify({ key, data }));
	} catch {
		// storage full or unavailable
	}
}

/**
 * Shared hook for fetching enriched data for diary entries.
 * Deduplicates titleIds, batches requests (200 per batch, parallel),
 * uses a stable dependency key to avoid re-fetching,
 * and caches results in sessionStorage for instant repeat visits.
 */
export function useEnrichedData(entries: DiaryEntry[], enabled: boolean) {
	const uniqueTitleIds = useMemo(() => {
		const seen = new Set<string>();
		return entries
			.filter((e) => {
				if (seen.has(e.titleId)) return false;
				seen.add(e.titleId);
				return true;
			})
			.map((e) => e.titleId);
	}, [entries]);

	// Stable key — hash of all unique title IDs (not just count + first/last)
	const stableKey = useMemo(() => {
		if (uniqueTitleIds.length === 0) return "";
		const str = uniqueTitleIds.join("|");
		let hash = 0;
		for (let i = 0; i < str.length; i++) {
			hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
		}
		return `${uniqueTitleIds.length}:${hash}`;
	}, [uniqueTitleIds]);

	// Initialize from sessionStorage if key matches
	const [enrichedData, setEnrichedData] = useState<EnrichedDiaryEntry[]>(() => {
		if (!enabled || uniqueTitleIds.length === 0) return [];
		return readCache(stableKey) ?? [];
	});
	const [loading, setLoading] = useState(false);

	useEffect(() => {
		if (!enabled || uniqueTitleIds.length === 0) return;

		// If we have cached data for this key, show it immediately
		// but still re-fetch in the background to pick up new enrichment fields
		const cached = readCache(stableKey);
		if (cached && cached.length > 0) {
			setEnrichedData(cached);
			// Don't show loading spinner — we have data to show
		}

		let cancelled = false;

		async function fetchEnriched() {
			// Only show loading if we have no cached data
			if (!cached || cached.length === 0) setLoading(true);
			try {
				const batchPromises: Promise<{ entries: EnrichedDiaryEntry[] }>[] = [];
				for (let i = 0; i < uniqueTitleIds.length; i += 200) {
					const batch = uniqueTitleIds.slice(i, i + 200);
					batchPromises.push(
						fetch("/api/stats/enrich", {
							method: "POST",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify({ titleIds: batch }),
						}).then((res) =>
							res.ok ? (res.json() as Promise<{ entries: EnrichedDiaryEntry[] }>) : { entries: [] },
						),
					);
				}
				const batchResults = await Promise.all(batchPromises);
				if (!cancelled) {
					const freshData = batchResults.flatMap((r) => r.entries);
					setEnrichedData(freshData);
					writeCache(stableKey, freshData);
				}
			} catch {
				// silent — cached data still showing if available
			} finally {
				if (!cancelled) setLoading(false);
			}
		}

		fetchEnriched();
		return () => {
			cancelled = true;
		};
	}, [enabled, stableKey]); // eslint-disable-line react-hooks/exhaustive-deps

	return { enrichedData, enrichLoading: loading };
}
