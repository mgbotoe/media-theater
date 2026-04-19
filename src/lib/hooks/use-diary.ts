"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { loadDemoSnapshot } from "@/lib/demo";
import { updateStoredToken, useAuth } from "./use-auth";

/** Normalize timestamps to second precision for consistent dedup across CineVault (ms) and Trakt (s) */
export function normalizeTimestamp(ts: string): string {
	if (!ts) return ts;
	return ts.replace(/\.\d+Z$/, ".000Z");
}

/** Safe sort comparator that handles empty/invalid watchedAt (skeleton entries have watchedAt: "") */
export function watchedAtComparator(a: { watchedAt: string }, b: { watchedAt: string }): number {
	const timeA = a.watchedAt ? new Date(a.watchedAt).getTime() : 0;
	const timeB = b.watchedAt ? new Date(b.watchedAt).getTime() : 0;
	return (timeB || 0) - (timeA || 0);
}

export type DiaryEntrySource = "cinevault" | "trakt";

export interface DiaryEntry {
	id: string;
	titleId: string;
	title: string;
	posterPath: string | null;
	mediaType: "movie" | "tv";
	year: number | null;
	watchedAt: string;
	rating: string;
	notes: string;
	updatedAt: number;
	deletedAt: number | null;
	/** Entry origin: 'cinevault' (created in-app) or 'trakt' (imported) */
	source?: DiaryEntrySource | null;
	/** Timestamp when successfully pushed to Trakt */
	traktSyncedAt?: number | null;
}

/**
 * @internal Only used by DiaryProvider. Import `useDiary` instead.
 * Direct usage bypasses the singleton context and creates duplicate fetch instances.
 */
export function useDiaryInternal() {
	const [entries, setEntries] = useState<DiaryEntry[]>([]);
	const [idsLoaded, setIdsLoaded] = useState(false);
	const [fullLoaded, setFullLoaded] = useState(false);
	const { token, isAuthenticated, isDemo } = useAuth();
	const fullFetchedRef = useRef(false);
	const fetchPromiseRef = useRef<Promise<DiaryEntry[]> | null>(null);

	// Demo mode — load from static snapshot JSON instead of Turso.
	useEffect(() => {
		if (!isDemo) return;
		let cancelled = false;
		(async () => {
			const snapshot = await loadDemoSnapshot();
			if (cancelled) return;
			const diary = Array.isArray(snapshot.diary) ? (snapshot.diary as DiaryEntry[]) : [];
			setEntries(diary);
			setIdsLoaded(true);
			setFullLoaded(true);
			fullFetchedRef.current = true;
		})();
		return () => {
			cancelled = true;
		};
	}, [isDemo]);

	// On mount: fetch lightweight IDs for watchedIds Set
	useEffect(() => {
		if (isDemo) return; // handled by the demo effect above
		if (!isAuthenticated || !token) {
			setIdsLoaded(true);
			return;
		}

		let cancelled = false;

		async function loadIds() {
			try {
				const res = await fetch("/api/sync/diary?fields=ids", {
					headers: { Authorization: `Bearer ${token}` },
				});
				if (!res.ok || cancelled) return;

				const data = (await res.json()) as {
					items: { id: string; titleId: string; mediaType: string }[];
					newToken?: string;
				};
				const { items } = data;

				// Token was refreshed/recovered server-side — update client
				if (data.newToken) {
					updateStoredToken(data.newToken);
				}

				if (!cancelled && !fullFetchedRef.current) {
					// Create lightweight entries with just enough data for watchedIds
					// Skip if full entries were already fetched (e.g. by concurrent importEntries)
					setEntries(
						items.map((item) => ({
							id: item.id,
							titleId: item.titleId,
							title: "",
							posterPath: null,
							mediaType: item.mediaType as "movie" | "tv",
							year: null,
							watchedAt: "",
							rating: "",
							notes: "",
							updatedAt: 0,
							deletedAt: null,
						})),
					);
				}
			} catch {
				// Silent fail
			} finally {
				if (!cancelled) setIdsLoaded(true);
			}
		}

		loadIds();
		return () => {
			cancelled = true;
		};
	}, [isAuthenticated, token]);

	// Ref to always access current entries without stale closures
	const entriesRef = useRef(entries);
	entriesRef.current = entries;

	/** Fetch full diary entries from Turso (on-demand, deduplicated) */
	const fetchFullEntries = useCallback(async (): Promise<DiaryEntry[]> => {
		if (!token || fullFetchedRef.current) return entriesRef.current;

		// Deduplicate concurrent in-flight requests
		if (fetchPromiseRef.current) return fetchPromiseRef.current;

		const promise = (async () => {
			try {
				const res = await fetch("/api/sync/diary?since=0", {
					headers: { Authorization: `Bearer ${token}` },
				});
				if (!res.ok) return entriesRef.current;

				const { items } = (await res.json()) as { items: DiaryEntry[] };
				const sorted = items.sort(watchedAtComparator);
				setEntries(sorted);
				setFullLoaded(true);
				fullFetchedRef.current = true;
				return sorted;
			} catch {
				return entriesRef.current;
			} finally {
				fetchPromiseRef.current = null;
			}
		})();

		fetchPromiseRef.current = promise;
		return promise;
	}, [token]);

	const addEntry = useCallback(
		(entry: Omit<DiaryEntry, "id" | "updatedAt" | "deletedAt">) => {
			const now = Date.now();
			const newEntry: DiaryEntry = {
				...entry,
				id: crypto.randomUUID(),
				updatedAt: now,
				deletedAt: null,
				source: entry.source ?? "cinevault",
			};

			setEntries((prev) => [newEntry, ...prev]);

			if (token) {
				fetch("/api/sync/diary", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${token}`,
					},
					body: JSON.stringify({ items: [newEntry] }),
				}).catch((err) => console.error("[Diary] push failed:", err));
			}

			return newEntry;
		},
		[token],
	);

	const removeEntry = useCallback(
		(id: string) => {
			const now = Date.now();
			let entryToSync: DiaryEntry | undefined;

			// Capture the updated entry from the state updater (runs synchronously)
			setEntries((prev) =>
				prev.map((e) => {
					if (e.id === id) {
						entryToSync = { ...e, deletedAt: now, updatedAt: now };
						return entryToSync;
					}
					return e;
				}),
			);

			if (token && entryToSync) {
				fetch("/api/sync/diary", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${token}`,
					},
					body: JSON.stringify({ items: [entryToSync] }),
				}).catch((err) => console.error("[Diary] delete push failed:", err));
			}
		},
		[token],
	);

	const activeEntries = useMemo(() => entries.filter((e) => !e.deletedAt), [entries]);

	const watchedIds = useMemo(() => new Set(activeEntries.map((e) => e.titleId)), [activeEntries]);

	const getEntryForTitle = useCallback(
		(titleId: string) =>
			activeEntries.find((e) => e.titleId === titleId && e.watchedAt !== "") ?? null,
		[activeEntries],
	);

	const getEntriesForTitle = useCallback(
		(titleId: string) => activeEntries.filter((e) => e.titleId === titleId && e.watchedAt !== ""),
		[activeEntries],
	);

	const importEntries = useCallback(
		async (newEntries: Omit<DiaryEntry, "id" | "updatedAt" | "deletedAt">[]) => {
			const now = Date.now();

			// Fetch full entries to properly deduplicate
			const currentEntries = fullFetchedRef.current ? entriesRef.current : await fetchFullEntries();
			const active = currentEntries.filter((e) => !e.deletedAt);
			// Normalize timestamps for consistent dedup (CineVault uses ms, Trakt uses seconds)
			const existingKeys = new Set(
				active.map((e) => `${e.titleId}-${normalizeTimestamp(e.watchedAt)}`),
			);

			const deduped = newEntries
				.filter((e) => !existingKeys.has(`${e.titleId}-${normalizeTimestamp(e.watchedAt)}`))
				.map((e) => ({
					...e,
					id: crypto.randomUUID(),
					updatedAt: now,
					deletedAt: null,
					source: e.source ?? ("trakt" as DiaryEntrySource),
				}));

			if (deduped.length === 0) return;

			setEntries((prev) => [...deduped, ...prev].sort(watchedAtComparator));

			if (token) {
				fetch("/api/sync/diary", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${token}`,
					},
					body: JSON.stringify({ items: deduped }),
				}).catch((err) => console.error("[Diary] import push failed:", err));
			}
		},
		[token, fetchFullEntries],
	);

	return {
		entries: activeEntries,
		watchedIds,
		loaded: idsLoaded,
		fullLoaded,
		addEntry,
		removeEntry,
		getEntryForTitle,
		getEntriesForTitle,
		importEntries,
		fetchFullEntries,
	};
}

export type DiaryReturn = ReturnType<typeof useDiaryInternal>;

// Re-export useDiary as the context-based version
export { useDiaryFromContext as useDiary } from "./diary-context";
