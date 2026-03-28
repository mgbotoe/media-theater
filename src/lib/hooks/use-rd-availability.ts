"use client";

import { useEffect, useRef, useState } from "react";
import { parseSlug } from "@/lib/utils";
import type { MediaCard } from "@/types/media";

const SESSION_CACHE_KEY = "cinevault-rd-cache";

function loadSessionCache(): Record<string, boolean> {
	if (typeof window === "undefined") return {};
	try {
		const raw = sessionStorage.getItem(SESSION_CACHE_KEY);
		return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
	} catch {
		return {};
	}
}

function saveSessionCache(cache: Record<string, boolean>) {
	sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(cache));
}

export function useRdAvailability(items: MediaCard[], enabled: boolean) {
	const [available, setAvailable] = useState<Set<string>>(new Set());
	const [loading, setLoading] = useState(false);
	const fetchedRef = useRef(false);

	useEffect(() => {
		if (!enabled || items.length === 0 || fetchedRef.current) return;
		fetchedRef.current = true;

		const sessionCache = loadSessionCache();
		const alreadyCached = new Set<string>();
		const toCheck: { titleId: string; type: "movie" | "tv"; tmdbId: number }[] = [];

		for (const item of items) {
			if (item.id in sessionCache) {
				if (sessionCache[item.id]) alreadyCached.add(item.id);
				continue;
			}

			const parsed = parseSlug(item.id);
			if (parsed) {
				toCheck.push({
					titleId: item.id,
					type: parsed.type,
					tmdbId: parsed.tmdbId,
				});
			}
		}

		// Set cached results immediately
		if (alreadyCached.size > 0) {
			setAvailable(alreadyCached);
		}

		if (toCheck.length === 0) return;

		setLoading(true);

		// Batch in groups of 20 to avoid overwhelming the API
		async function checkBatches() {
			const allResults = new Map<string, boolean>();
			for (const [, v] of alreadyCached.entries()) {
				allResults.set(v, true);
			}

			for (let i = 0; i < toCheck.length; i += 20) {
				const batch = toCheck.slice(i, i + 20);
				try {
					const res = await fetch("/api/rd/check", {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({ titles: batch }),
					});
					if (res.ok) {
						const data = (await res.json()) as {
							results: { titleId: string; available: boolean }[];
						};
						for (const r of data.results) {
							allResults.set(r.titleId, r.available);
							sessionCache[r.titleId] = r.available;
						}
					}
				} catch {
					// Continue with other batches
				}
			}

			saveSessionCache(sessionCache);
			const availableSet = new Set<string>();
			for (const [id, isAvailable] of allResults) {
				if (isAvailable) availableSet.add(id);
			}
			setAvailable(availableSet);
			setLoading(false);
		}

		checkBatches();
	}, [enabled, items]);

	// Reset when items change significantly
	useEffect(() => {
		fetchedRef.current = false;
	}, [items.length]);

	return { available, loading };
}
