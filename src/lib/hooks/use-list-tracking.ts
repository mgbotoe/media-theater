"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./use-auth";

interface ListSnapshot {
	listId: number;
	titleIds: string[];
	snapshotAt: string;
	updatedAt: number;
}

export function useListTracking(listId: number, currentTitleIds: string[]) {
	const [snapshots, setSnapshots] = useState<Record<number, ListSnapshot>>({});
	const [loaded, setLoaded] = useState(false);
	const { token, isAuthenticated } = useAuth();

	// Load from Turso on mount
	useEffect(() => {
		if (!isAuthenticated || !token) {
			setLoaded(true);
			return;
		}

		let cancelled = false;

		async function load() {
			try {
				const res = await fetch("/api/sync/list-snapshots?since=0", {
					headers: { Authorization: `Bearer ${token}` },
				});
				if (!res.ok || cancelled) return;

				const { items } = (await res.json()) as {
					items: {
						listId: string;
						titleIds: string;
						snapshotAt: string;
						updatedAt: number;
					}[];
				};

				const record: Record<number, ListSnapshot> = {};
				for (const item of items) {
					const id = Number(item.listId);
					record[id] = {
						listId: id,
						titleIds: item.titleIds.split(",").filter(Boolean),
						snapshotAt: item.snapshotAt,
						updatedAt: item.updatedAt,
					};
				}
				if (!cancelled) setSnapshots(record);
			} catch {
				// Silent fail
			} finally {
				if (!cancelled) setLoaded(true);
			}
		}

		load();
		return () => {
			cancelled = true;
		};
	}, [isAuthenticated, token]);

	const previousSnapshot = snapshots[listId];
	const previousIds = new Set(previousSnapshot?.titleIds || []);

	const newTitleIds = loaded ? currentTitleIds.filter((id) => !previousIds.has(id)) : [];
	const newCount = newTitleIds.length;
	const isFirstVisit = !previousSnapshot;

	const updateSnapshot = useCallback(() => {
		const now = Date.now();
		const snapshot: ListSnapshot = {
			listId,
			titleIds: currentTitleIds,
			snapshotAt: new Date().toISOString(),
			updatedAt: now,
		};

		// Optimistic update
		setSnapshots((prev) => ({ ...prev, [listId]: snapshot }));

		// Push to Turso
		if (token) {
			fetch("/api/sync/list-snapshots", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`,
				},
				body: JSON.stringify({
					items: [
						{
							listId: String(listId),
							titleIds: currentTitleIds.join(","),
							snapshotAt: snapshot.snapshotAt,
							updatedAt: now,
						},
					],
				}),
			}).catch(() => {});
		}
	}, [listId, currentTitleIds, token]);

	// Auto-snapshot on first visit
	useEffect(() => {
		if (loaded && isFirstVisit && currentTitleIds.length > 0) {
			updateSnapshot();
		}
	}, [loaded, isFirstVisit, currentTitleIds.length, updateSnapshot]);

	return {
		loaded,
		syncStatus: "idle" as const,
		newTitleIds: new Set(newTitleIds),
		newCount,
		isFirstVisit,
		updateSnapshot,
	};
}
