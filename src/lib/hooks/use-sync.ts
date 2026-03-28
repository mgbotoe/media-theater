"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type SyncStatus = "idle" | "syncing" | "error";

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

	const push = useCallback(async () => {
		if (!token || !enabled || isSyncingRef.current) return;
		isSyncingRef.current = true;
		setSyncStatus("syncing");
		try {
			const res = await fetch(`/api/sync/${endpoint}`, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`,
				},
				body: JSON.stringify({ items: localItemsRef.current }),
			});
			if (res.ok) {
				const now = Date.now();
				setLastSyncAt(now);
				localStorage.setItem(LAST_SYNC_PREFIX + endpoint, String(now));
				setSyncStatus("idle");
			} else {
				setSyncStatus("error");
			}
		} catch {
			setSyncStatus("error");
		} finally {
			isSyncingRef.current = false;
		}
	}, [token, enabled, endpoint]);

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

	return { syncStatus, lastSyncAt, triggerSync, pull, push };
}
