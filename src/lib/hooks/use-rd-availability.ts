"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
	const checkedIdsRef = useRef<Set<string>>(new Set());
	const itemsRef = useRef(items);
	itemsRef.current = items;

	// Stable key derived from item IDs — prevents effect re-fires on array reference changes
	const itemKey = useMemo(() => {
		if (items.length === 0) return "";
		return items.map((i) => i.id).join(",");
	}, [items]);

	useEffect(() => {
		if (!enabled || !itemKey) return;

		const currentItems = itemsRef.current;
		const sessionCache = loadSessionCache();
		const immediateAvailable = new Set<string>();
		const toCheck: { titleId: string; type: "movie" | "tv"; tmdbId: number }[] = [];

		for (const item of currentItems) {
			if (checkedIdsRef.current.has(item.id)) {
				if (sessionCache[item.id]) immediateAvailable.add(item.id);
				continue;
			}
			if (item.id in sessionCache) {
				checkedIdsRef.current.add(item.id);
				if (sessionCache[item.id]) immediateAvailable.add(item.id);
				continue;
			}
			const parsed = parseSlug(item.id);
			if (parsed) {
				toCheck.push({ titleId: item.id, type: parsed.type, tmdbId: parsed.tmdbId });
			}
		}

		if (immediateAvailable.size > 0) {
			setAvailable((prev) => {
				const next = new Set(prev);
				for (const id of immediateAvailable) next.add(id);
				return next;
			});
		}

		// Reset loading if nothing to check (fixes stuck spinner from interrupted prior run)
		if (toCheck.length === 0) {
			setLoading(false);
			return;
		}

		let cancelled = false;
		setLoading(true);

		async function checkBatches() {
			const newAvailable = new Set<string>();

			for (let i = 0; i < toCheck.length; i += 20) {
				if (cancelled) return;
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
							sessionCache[r.titleId] = r.available;
							checkedIdsRef.current.add(r.titleId);
							if (r.available) newAvailable.add(r.titleId);
						}
					}
				} catch {
					// Continue with other batches
				}
			}

			if (cancelled) return;
			saveSessionCache(sessionCache);
			setAvailable((prev) => {
				const next = new Set(prev);
				for (const id of newAvailable) next.add(id);
				return next;
			});
			setLoading(false);
		}

		checkBatches();

		return () => {
			cancelled = true;
		};
	}, [enabled, itemKey]);

	return { available, loading };
}
