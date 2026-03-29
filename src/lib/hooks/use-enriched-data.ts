"use client";

import { useEffect, useMemo, useState } from "react";
import type { EnrichedDiaryEntry } from "@/app/api/stats/enrich/route";
import type { DiaryEntry } from "@/lib/hooks/use-diary";

/**
 * Shared hook for fetching enriched data for diary entries.
 * Deduplicates titleIds, batches requests (200 per batch, parallel),
 * and uses a stable dependency key to avoid re-fetching.
 */
export function useEnrichedData(entries: DiaryEntry[], enabled: boolean) {
	const [enrichedData, setEnrichedData] = useState<EnrichedDiaryEntry[]>([]);
	const [loading, setLoading] = useState(false);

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

	// Stable key — only changes when unique titles actually change
	const titleCount = uniqueTitleIds.length;
	const firstId = uniqueTitleIds[0] ?? "";
	const lastId = uniqueTitleIds[titleCount - 1] ?? "";
	const stableKey = `${titleCount}:${firstId}:${lastId}`;

	useEffect(() => {
		if (!enabled || uniqueTitleIds.length === 0) return;

		let cancelled = false;

		async function fetchEnriched() {
			setLoading(true);
			try {
				// Fire all batches in parallel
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
					setEnrichedData(batchResults.flatMap((r) => r.entries));
				}
			} catch {
				// silent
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
