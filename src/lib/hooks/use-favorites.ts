"use client";

import { useCallback, useEffect, useState } from "react";
import type { MediaCard } from "@/types/media";

const STORAGE_KEY = "cinevault-favorites";

interface FavoriteItem extends MediaCard {
	favoritedAt: string;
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

export function useFavorites() {
	const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
	const [loaded, setLoaded] = useState(false);

	useEffect(() => {
		setFavorites(loadFavorites());
		setLoaded(true);
	}, []);

	const isFavorite = useCallback(
		(titleId: string) => favorites.some((f) => f.id === titleId),
		[favorites],
	);

	const toggleFavorite = useCallback((media: MediaCard) => {
		setFavorites((prev) => {
			const exists = prev.some((f) => f.id === media.id);
			const updated = exists
				? prev.filter((f) => f.id !== media.id)
				: [{ ...media, favoritedAt: new Date().toISOString() }, ...prev];
			saveFavorites(updated);
			return updated;
		});
	}, []);

	const removeFavorite = useCallback((titleId: string) => {
		setFavorites((prev) => {
			const updated = prev.filter((f) => f.id !== titleId);
			saveFavorites(updated);
			return updated;
		});
	}, []);

	return { favorites, loaded, isFavorite, toggleFavorite, removeFavorite };
}
