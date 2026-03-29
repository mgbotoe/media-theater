"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "./use-auth";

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
	const { token, isAuthenticated } = useAuth();
	const fullFetchedRef = useRef(false);

	// On mount: fetch lightweight IDs for watchedIds Set
	useEffect(() => {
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

				const { items } = (await res.json()) as {
					items: { id: string; titleId: string; mediaType: string }[];
				};

				if (!cancelled) {
					// Create lightweight entries with just enough data for watchedIds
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

	/** Fetch full diary entries from Turso (on-demand) */
	const fetchFullEntries = useCallback(async (): Promise<DiaryEntry[]> => {
		if (!token || fullFetchedRef.current) return entriesRef.current;

		try {
			const res = await fetch("/api/sync/diary?since=0", {
				headers: { Authorization: `Bearer ${token}` },
			});
			if (!res.ok) return entriesRef.current;

			const { items } = (await res.json()) as { items: DiaryEntry[] };
			const sorted = items.sort(
				(a, b) => new Date(b.watchedAt).getTime() - new Date(a.watchedAt).getTime(),
			);
			setEntries(sorted);
			setFullLoaded(true);
			fullFetchedRef.current = true;
			return sorted;
		} catch {
			return entriesRef.current;
		}
	}, [token]);

	const addEntry = useCallback(
		(entry: Omit<DiaryEntry, "id" | "updatedAt" | "deletedAt">) => {
			const now = Date.now();
			const newEntry: DiaryEntry = {
				...entry,
				id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
				updatedAt: now,
				deletedAt: null,
				source: entry.source ?? "cinevault",
			};

			// Optimistic update
			setEntries((prev) => [newEntry, ...prev]);

			// Push to Turso
			if (token) {
				fetch("/api/sync/diary", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${token}`,
					},
					body: JSON.stringify({ items: [newEntry] }),
				}).catch(() => {});
			}

			return newEntry;
		},
		[token],
	);

	const removeEntry = useCallback(
		(id: string) => {
			const now = Date.now();

			// Optimistic soft-delete
			setEntries((prev) =>
				prev.map((e) => (e.id === id ? { ...e, deletedAt: now, updatedAt: now } : e)),
			);

			// Push to Turso
			if (token) {
				const entry = entriesRef.current.find((e) => e.id === id);
				if (entry) {
					fetch("/api/sync/diary", {
						method: "POST",
						headers: {
							"Content-Type": "application/json",
							Authorization: `Bearer ${token}`,
						},
						body: JSON.stringify({
							items: [{ ...entry, deletedAt: now, updatedAt: now }],
						}),
					}).catch(() => {});
				}
			}
		},
		[token],
	);

	const activeEntries = useMemo(() => entries.filter((e) => !e.deletedAt), [entries]);

	const watchedIds = useMemo(() => new Set(activeEntries.map((e) => e.titleId)), [activeEntries]);

	const getEntryForTitle = useCallback(
		(titleId: string) => activeEntries.find((e) => e.titleId === titleId) ?? null,
		[activeEntries],
	);

	const getEntriesForTitle = useCallback(
		(titleId: string) => activeEntries.filter((e) => e.titleId === titleId),
		[activeEntries],
	);

	const importEntries = useCallback(
		async (newEntries: Omit<DiaryEntry, "id" | "updatedAt" | "deletedAt">[]) => {
			const now = Date.now();

			// Fetch full entries to properly deduplicate
			const currentEntries = fullFetchedRef.current ? entriesRef.current : await fetchFullEntries();
			const active = currentEntries.filter((e) => !e.deletedAt);
			const existingKeys = new Set(active.map((e) => `${e.titleId}-${e.watchedAt}`));

			const deduped = newEntries
				.filter((e) => !existingKeys.has(`${e.titleId}-${e.watchedAt}`))
				.map((e, i) => ({
					...e,
					id: `${now + i}-${Math.random().toString(36).slice(2, 8)}`,
					updatedAt: now,
					deletedAt: null,
				}));

			if (deduped.length === 0) return;

			// Optimistic update
			setEntries((prev) =>
				[...deduped, ...prev].sort(
					(a, b) => new Date(b.watchedAt).getTime() - new Date(a.watchedAt).getTime(),
				),
			);

			// Push to Turso
			if (token) {
				fetch("/api/sync/diary", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${token}`,
					},
					body: JSON.stringify({ items: deduped }),
				}).catch(() => {});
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
