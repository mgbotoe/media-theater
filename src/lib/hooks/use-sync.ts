"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type SyncStatus = "idle" | "syncing" | "error";

export interface SyncResult {
	inserted: number;
	updated: number;
	total: number;
}

const PUSH_CHUNK_SIZE = 500;

interface UseSyncOptions<T> {
	endpoint: string;
	token: string | null;
	localItems: T[];
	getUpdatedAt: (item: T) => number;
	mergeItems: (local: T[], remote: T[]) => T[];
	onMerged: (merged: T[]) => void;
	enabled: boolean;
}

const LAST_SYNC_PREFIX = "cinevault-last-sync-";

export function useSync<T>({
	endpoint,
	token,
	localItems,
	getUpdatedAt,
	mergeItems,
	onMerged,
	enabled,
}: UseSyncOptions<T>) {
	const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
	const [lastSyncAt, setLastSyncAt] = useState<number>(0);
	const [lastSyncResult, setLastSyncResult] = useState<SyncResult | null>(null);
	const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const isSyncingRef = useRef(false);

	// Refs to avoid stale closures in pull/push
	const localItemsRef = useRef(localItems);
	localItemsRef.current = localItems;
	const mergeItemsRef = useRef(mergeItems);
	mergeItemsRef.current = mergeItems;
	const onMergedRef = useRef(onMerged);
	onMergedRef.current = onMerged;

	useEffect(() => {
		if (typeof window === "undefined") return;
		const stored = localStorage.getItem(LAST_SYNC_PREFIX + endpoint);
		if (stored) setLastSyncAt(Number(stored));
	}, [endpoint]);

	const pull = useCallback(async () => {
		if (!token || !enabled) return;
		try {
			const res = await fetch(`/api/sync/${endpoint}?since=${lastSyncAt}`, {
				headers: { Authorization: `Bearer ${token}` },
			});
			if (!res.ok) return;
			const { items: remoteItems } = (await res.json()) as {
				items: T[];
			};
			if (remoteItems.length > 0) {
				const merged = mergeItemsRef.current(localItemsRef.current, remoteItems);
				onMergedRef.current(merged);
			}
		} catch {
			// Silent fail on pull
		}
	}, [token, enabled, endpoint, lastSyncAt]);

	const pushItems = useCallback(
		async (items: T[]) => {
			if (!token || !enabled || isSyncingRef.current) return null;
			isSyncingRef.current = true;
			setSyncStatus("syncing");
			try {
				if (items.length === 0) {
					const result: SyncResult = { inserted: 0, updated: 0, total: 0 };
					setLastSyncResult(result);
					setSyncStatus("idle");
					isSyncingRef.current = false;
					return result;
				}

				let allOk = true;
				const totals: SyncResult = { inserted: 0, updated: 0, total: 0 };
				for (let i = 0; i < items.length; i += PUSH_CHUNK_SIZE) {
					const chunk = items.slice(i, i + PUSH_CHUNK_SIZE);
					const res = await fetch(`/api/sync/${endpoint}`, {
						method: "POST",
						headers: {
							"Content-Type": "application/json",
							Authorization: `Bearer ${token}`,
						},
						body: JSON.stringify({ items: chunk }),
					});
					if (!res.ok) {
						allOk = false;
						break;
					}
					const result = (await res.json()) as SyncResult;
					totals.inserted += result.inserted;
					totals.updated += result.updated;
					totals.total += result.total;
				}
				if (allOk) {
					const now = Date.now();
					setLastSyncAt(now);
					setLastSyncResult(totals);
					localStorage.setItem(LAST_SYNC_PREFIX + endpoint, String(now));
					setSyncStatus("idle");
					return totals;
				}
				setSyncStatus("error");
				return null;
			} catch {
				setSyncStatus("error");
				return null;
			} finally {
				isSyncingRef.current = false;
			}
		},
		[token, enabled, endpoint],
	);

	const push = useCallback(async () => {
		const changedItems = localItemsRef.current.filter((item) => getUpdatedAt(item) > lastSyncAt);
		return pushItems(changedItems);
	}, [pushItems, getUpdatedAt, lastSyncAt]);

	const pushAll = useCallback(async () => {
		return pushItems([...localItemsRef.current]);
	}, [pushItems]);

	// Pull on mount
	useEffect(() => {
		if (token && enabled) {
			pull();
		}
	}, [token, enabled]); // eslint-disable-line react-hooks/exhaustive-deps

	const triggerSync = useCallback(() => {
		if (debounceRef.current) clearTimeout(debounceRef.current);
		debounceRef.current = setTimeout(() => push(), 500);
	}, [push]);

	return { syncStatus, lastSyncAt, lastSyncResult, triggerSync, pull, push, pushAll };
}
