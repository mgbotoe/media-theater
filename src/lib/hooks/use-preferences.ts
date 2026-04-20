"use client";

import { useEffect, useState } from "react";
import type { EnrichedDiaryEntry } from "@/app/api/stats/enrich/route";
import { aggregateActors, aggregateGenres } from "@/lib/stats-utils";
import { useDiary } from "./use-diary";

const STORAGE_KEY = "cinevault-preferences";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MIN_DIARY_ENTRIES = 5;

/** Genre → accent color mapping for section tinting */
export const GENRE_TINTS: Record<string, string> = {
	Action: "rgba(255,77,90,0.5)",
	Adventure: "rgba(52,209,191,0.5)",
	Animation: "rgba(168,85,247,0.5)",
	Comedy: "rgba(224,146,46,0.5)",
	Crime: "rgba(255,77,90,0.5)",
	Documentary: "rgba(52,209,191,0.5)",
	Drama: "rgba(52,209,191,0.5)",
	Family: "rgba(224,146,46,0.5)",
	Fantasy: "rgba(168,85,247,0.5)",
	History: "rgba(224,146,46,0.5)",
	Horror: "rgba(255,77,90,0.5)",
	Music: "rgba(168,85,247,0.5)",
	Mystery: "rgba(168,85,247,0.5)",
	Romance: "rgba(255,77,90,0.5)",
	"Science Fiction": "rgba(168,85,247,0.5)",
	"TV Movie": "rgba(52,209,191,0.5)",
	Thriller: "rgba(255,77,90,0.5)",
	War: "rgba(255,77,90,0.5)",
	Western: "rgba(224,146,46,0.5)",
};

interface CachedPreferences {
	topGenre: string;
	topActor: string;
	computedAt: number;
}

export interface UserPreferences {
	topGenre: string;
	topActor: string;
	genreTint: string | null;
}

function loadCached(): CachedPreferences | null {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw) as CachedPreferences;
		if (Date.now() - parsed.computedAt > CACHE_TTL_MS) return null;
		return parsed;
	} catch {
		return null;
	}
}

/**
 * Returns personalized preferences (top genre + actor) derived from the user's diary.
 * Fetches enrichment data in the background and caches results for 24h.
 * Returns null if diary has fewer than MIN_DIARY_ENTRIES entries.
 */
export function usePreferences(): UserPreferences | null {
	const { entries, fullLoaded } = useDiary();
	// Always start null on both server + client to avoid hydration mismatch.
	// (Previously used a useState initializer that called loadCached() → localStorage,
	// which read as null on SSR and as cached data on client hydration → mismatch.)
	const [prefs, setPrefs] = useState<UserPreferences | null>(null);

	// Hydrate from cache after mount — client-only, no SSR drift.
	useEffect(() => {
		const cached = loadCached();
		if (cached) {
			setPrefs({
				topGenre: cached.topGenre,
				topActor: cached.topActor,
				genreTint: GENRE_TINTS[cached.topGenre] ?? null,
			});
		}
	}, []);

	useEffect(() => {
		if (!fullLoaded) return;

		const active = entries.filter((e) => !e.deletedAt);
		if (active.length < MIN_DIARY_ENTRIES) return;

		// Check if cache is still fresh
		const cached = loadCached();
		if (cached) {
			setPrefs({
				topGenre: cached.topGenre,
				topActor: cached.topActor,
				genreTint: GENRE_TINTS[cached.topGenre] ?? null,
			});
			return;
		}

		// Compute in background — fetch enrichment for unique title IDs
		const titleIds = [...new Set(active.map((e) => e.titleId))];
		let cancelled = false;

		async function compute() {
			try {
				const res = await fetch("/api/stats/enrich", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ titleIds }),
				});
				if (!res.ok || cancelled) return;

				const data = (await res.json()) as { entries: EnrichedDiaryEntry[] };
				if (cancelled) return;

				const genreCounts = aggregateGenres(data.entries);
				const actorCounts = aggregateActors(data.entries);

				const topGenre = [...genreCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
				const topActor = [...actorCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";

				if (!topGenre && !topActor) return;

				const result: CachedPreferences = { topGenre, topActor, computedAt: Date.now() };
				localStorage.setItem(STORAGE_KEY, JSON.stringify(result));

				setPrefs({
					topGenre,
					topActor,
					genreTint: GENRE_TINTS[topGenre] ?? null,
				});
			} catch {
				// Silently fail — personalization is optional
			}
		}

		compute();
		return () => {
			cancelled = true;
		};
	}, [entries, fullLoaded]);

	return prefs;
}
