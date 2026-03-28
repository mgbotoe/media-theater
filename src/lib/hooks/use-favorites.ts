"use client";

import { useCallback, useEffect, useState } from "react";
import type { MediaCard } from "@/types/media";
import { useAuth } from "./use-auth";
import { useSync } from "./use-sync";

const STORAGE_KEY = "cinevault-favorites";

interface FavoriteItem extends MediaCard {
	favoritedAt: string;
	updatedAt: number;
	deletedAt: number | null;
}

function loadFavorites(): FavoriteItem[] {
	if (typeof window === "undefined") return [];
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		return raw ? (JSON.parse(raw) as FavoriteItem[]) : [];
	} catch {
		return [];
	}
}

function saveFavorites(items: FavoriteItem[]) {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function mergeByUpdatedAt(local: FavoriteItem[], remote: FavoriteItem[]): FavoriteItem[] {
	const map = new Map<string, FavoriteItem>();
	for (const item of local) map.set(item.id, item);
	for (const item of remote) {
		const existing = map.get(item.id);
		if (!existing || item.updatedAt > existing.updatedAt) {
			map.set(item.id, item);
		}
	}
	return Array.from(map.values());
}

export function useFavorites() {
	const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
	const [loaded, setLoaded] = useState(false);
	const { token, isAuthenticated } = useAuth();

	useEffect(() => {
		const stored = loadFavorites();
		if (stored.length > 0) setFavorites(stored);
		setLoaded(true);
	}, []);

	const { syncStatus, triggerSync } = useSync<FavoriteItem>({
		endpoint: "favorites",
		token,
		localItems: favorites,
		getUpdatedAt: (item) => item.updatedAt,
		mergeItems: mergeByUpdatedAt,
		onMerged: (merged) => {
			setFavorites(merged);
			saveFavorites(merged);
		},
		enabled: isAuthenticated,
	});

	const activeFavorites = favorites.filter((f) => !f.deletedAt);

	const isFavorite = useCallback(
		(titleId: string) => activeFavorites.some((f) => f.id === titleId),
		[activeFavorites],
	);

	const toggleFavorite = useCallback(
		(media: MediaCard) => {
			const now = Date.now();
			setFavorites((prev) => {
				const existing = prev.find((f) => f.id === media.id);
				let updated: FavoriteItem[];
				if (existing && !existing.deletedAt) {
					updated = prev.map((f) =>
						f.id === media.id ? { ...f, deletedAt: now, updatedAt: now } : f,
					);
				} else {
					const newFav: FavoriteItem = {
						...media,
						favoritedAt: new Date().toISOString(),
						updatedAt: now,
						deletedAt: null,
					};
					updated = [newFav, ...prev.filter((f) => f.id !== media.id)];
				}
				saveFavorites(updated);
				return updated;
			});
			triggerSync();
		},
		[triggerSync],
	);

	const removeFavorite = useCallback(
		(titleId: string) => {
			const now = Date.now();
			setFavorites((prev) => {
				const updated = prev.map((f) =>
					f.id === titleId ? { ...f, deletedAt: now, updatedAt: now } : f,
				);
				saveFavorites(updated);
				return updated;
			});
			triggerSync();
		},
		[triggerSync],
	);

	return {
		favorites: activeFavorites,
		loaded,
		syncStatus,
		isFavorite,
		toggleFavorite,
		removeFavorite,
	};
}
