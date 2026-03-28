"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "cinevault-list-snapshots";

interface ListSnapshot {
	listId: number;
	titleIds: string[];
	snapshotAt: string;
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

export function useListTracking(listId: number, currentTitleIds: string[]) {
	const [snapshots, setSnapshots] = useState<Record<number, ListSnapshot>>({});
	const [loaded, setLoaded] = useState(false);

	useEffect(() => {
		setSnapshots(loadSnapshots());
		setLoaded(true);
	}, []);

	const previousSnapshot = snapshots[listId];
	const previousIds = new Set(previousSnapshot?.titleIds || []);

	const newTitleIds = loaded ? currentTitleIds.filter((id) => !previousIds.has(id)) : [];
	const newCount = newTitleIds.length;
	const isFirstVisit = !previousSnapshot;

	const updateSnapshot = useCallback(() => {
		setSnapshots((prev) => {
			const updated = {
				...prev,
				[listId]: {
					listId,
					titleIds: currentTitleIds,
					snapshotAt: new Date().toISOString(),
				},
			};
			saveSnapshots(updated);
			return updated;
		});
	}, [listId, currentTitleIds]);

	// Auto-snapshot on first visit
	useEffect(() => {
		if (loaded && isFirstVisit && currentTitleIds.length > 0) {
			updateSnapshot();
		}
	}, [loaded, isFirstVisit, currentTitleIds.length, updateSnapshot]);

	return {
		loaded,
		newTitleIds: new Set(newTitleIds),
		newCount,
		isFirstVisit,
		updateSnapshot,
	};
}
