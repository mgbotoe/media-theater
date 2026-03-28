"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./use-auth";
import { useSync } from "./use-sync";

const STORAGE_KEY = "cinevault-list-snapshots";

interface ListSnapshot {
	listId: number;
	titleIds: string[];
	snapshotAt: string;
	updatedAt: number;
}

function loadSnapshots(): Record<number, ListSnapshot> {
	if (typeof window === "undefined") return {};
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		return raw ? (JSON.parse(raw) as Record<number, ListSnapshot>) : {};
	} catch {
		return {};
	}
}

function saveSnapshots(data: Record<number, ListSnapshot>) {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function mergeSnapshots(local: ListSnapshot[], remote: ListSnapshot[]): ListSnapshot[] {
	const map = new Map<number, ListSnapshot>();
	for (const item of local) map.set(Number(item.listId), item);
	for (const item of remote) {
		const id = Number(item.listId);
		const existing = map.get(id);
		if (!existing || item.updatedAt > existing.updatedAt) {
			map.set(id, { ...item, listId: id });
		}
	}
	return Array.from(map.values());
}

export function useListTracking(listId: number, currentTitleIds: string[]) {
	const [snapshots, setSnapshots] = useState<Record<number, ListSnapshot>>({});
	const [loaded, setLoaded] = useState(false);
	const { token, isAuthenticated } = useAuth();

	useEffect(() => {
		const stored = loadSnapshots();
		if (Object.keys(stored).length > 0) setSnapshots(stored);
		setLoaded(true);
	}, []);

	const snapshotArray = Object.values(snapshots);

	const { syncStatus, triggerSync } = useSync<ListSnapshot>({
		endpoint: "list-snapshots",
		token,
		localItems: snapshotArray,
		getUpdatedAt: (item) => item.updatedAt,
		mergeItems: mergeSnapshots,
		onMerged: (merged) => {
			const record: Record<number, ListSnapshot> = {};
			for (const s of merged) record[s.listId] = s;
			setSnapshots(record);
			saveSnapshots(record);
		},
		enabled: isAuthenticated,
	});

	const previousSnapshot = snapshots[listId];
	const previousIds = new Set(previousSnapshot?.titleIds || []);

	const newTitleIds = loaded ? currentTitleIds.filter((id) => !previousIds.has(id)) : [];
	const newCount = newTitleIds.length;
	const isFirstVisit = !previousSnapshot;

	const updateSnapshot = useCallback(() => {
		const now = Date.now();
		setSnapshots((prev) => {
			const updated = {
				...prev,
				[listId]: {
					listId,
					titleIds: currentTitleIds,
					snapshotAt: new Date().toISOString(),
					updatedAt: now,
				},
			};
			saveSnapshots(updated);
			return updated;
		});
		triggerSync();
	}, [listId, currentTitleIds, triggerSync]);

	// Auto-snapshot on first visit
	useEffect(() => {
		if (loaded && isFirstVisit && currentTitleIds.length > 0) {
			updateSnapshot();
		}
	}, [loaded, isFirstVisit, currentTitleIds.length, updateSnapshot]);

	return {
		loaded,
		syncStatus,
		newTitleIds: new Set(newTitleIds),
		newCount,
		isFirstVisit,
		updateSnapshot,
	};
}
