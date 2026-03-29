"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "./use-auth";
import { useSync } from "./use-sync";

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
}

const STORAGE_KEY = "cinevault-diary";

function loadEntries(): DiaryEntry[] {
	if (typeof window === "undefined") return [];
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		return raw ? (JSON.parse(raw) as DiaryEntry[]) : [];
	} catch {
		return [];
	}
}

// Cap local cache — full history lives in Turso, localStorage is just a read cache
const LOCAL_CACHE_LIMIT = 2000;

function saveEntries(entries: DiaryEntry[]) {
	const toSave = entries.length > LOCAL_CACHE_LIMIT ? entries.slice(0, LOCAL_CACHE_LIMIT) : entries;
	localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
}

function mergeByUpdatedAt(local: DiaryEntry[], remote: DiaryEntry[]): DiaryEntry[] {
	const map = new Map<string, DiaryEntry>();
	for (const item of local) map.set(item.id, item);
	for (const item of remote) {
		const existing = map.get(item.id);
		if (!existing || item.updatedAt > existing.updatedAt) {
			map.set(item.id, item);
		}
	}
	return Array.from(map.values()).sort(
		(a, b) => new Date(b.watchedAt).getTime() - new Date(a.watchedAt).getTime(),
	);
}

/**
 * @internal Only used by DiaryProvider. Import `useDiary` instead.
 * Direct usage bypasses the singleton context and creates duplicate sync instances.
 */
export function useDiaryInternal() {
	const [entries, setEntries] = useState<DiaryEntry[]>([]);
	const [loaded, setLoaded] = useState(false);
	const { token, isAuthenticated } = useAuth();

	// Load from localStorage after hydration (single state update)
	useEffect(() => {
		const stored = loadEntries();
		if (stored.length > 0) setEntries(stored);
		setLoaded(true);
	}, []);

	const { syncStatus, lastSyncResult, triggerSync, push, pushAll } = useSync<DiaryEntry>({
		endpoint: "diary",
		token,
		localItems: entries,
		getUpdatedAt: (item) => item.updatedAt,
		mergeItems: mergeByUpdatedAt,
		onMerged: (merged) => {
			// Skip update if nothing changed to prevent re-render flicker
			if (merged.length === entries.length) {
				const hasChange = merged.some(
					(m, i) => m.id !== entries[i]?.id || m.updatedAt !== entries[i]?.updatedAt,
				);
				if (!hasChange) return;
			}
			setEntries(merged);
			saveEntries(merged);
		},
		enabled: isAuthenticated,
	});

	const addEntry = useCallback(
		(entry: Omit<DiaryEntry, "id" | "updatedAt" | "deletedAt">) => {
			const now = Date.now();
			const newEntry: DiaryEntry = {
				...entry,
				id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
				updatedAt: now,
				deletedAt: null,
			};
			setEntries((prev) => {
				const updated = [newEntry, ...prev];
				saveEntries(updated);
				return updated;
			});
			triggerSync();
			return newEntry;
		},
		[triggerSync],
	);

	const removeEntry = useCallback(
		(id: string) => {
			const now = Date.now();
			setEntries((prev) => {
				const updated = prev.map((e) =>
					e.id === id ? { ...e, deletedAt: now, updatedAt: now } : e,
				);
				saveEntries(updated);
				return updated;
			});
			triggerSync();
		},
		[triggerSync],
	);

	const activeEntries = entries.filter((e) => !e.deletedAt);

	/** Shared set of watched title IDs — avoids rebuilding in every consumer */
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
		(newEntries: Omit<DiaryEntry, "id" | "updatedAt" | "deletedAt">[]) => {
			const now = Date.now();
			setEntries((prev) => {
				const active = prev.filter((e) => !e.deletedAt);
				const existingKeys = new Set(active.map((e) => `${e.titleId}-${e.watchedAt}`));
				const deduped = newEntries
					.filter((e) => !existingKeys.has(`${e.titleId}-${e.watchedAt}`))
					.map((e, i) => ({
						...e,
						id: `${now + i}-${Math.random().toString(36).slice(2, 8)}`,
						updatedAt: now,
						deletedAt: null,
					}));
				const updated = [...deduped, ...prev].sort(
					(a, b) => new Date(b.watchedAt).getTime() - new Date(a.watchedAt).getTime(),
				);
				saveEntries(updated);
				return updated;
			});
			triggerSync();
		},
		[triggerSync],
	);

	return {
		entries: activeEntries,
		watchedIds,
		loaded,
		syncStatus,
		lastSyncResult,
		addEntry,
		removeEntry,
		getEntryForTitle,
		getEntriesForTitle,
		importEntries,
		push,
		pushAll,
	};
}

export type DiaryReturn = ReturnType<typeof useDiaryInternal>;

// Re-export useDiary as the context-based version
export { useDiaryFromContext as useDiary } from "./diary-context";
