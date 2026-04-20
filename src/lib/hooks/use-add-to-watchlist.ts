"use client";

import { useCallback, useState } from "react";
import { updateStoredToken, useAuth } from "@/lib/hooks/use-auth";

export interface WatchlistAddResult {
	added: { movies: number; shows: number };
	existing: { movies: number; shows: number };
	not_found: { movies: { ids: { tmdb: number } }[]; shows: { ids: { tmdb: number } }[] };
}

export function useAddToWatchlist() {
	const { token } = useAuth();
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const add = useCallback(
		async (
			items: { tmdbId: number; mediaType: "movie" | "tv" }[],
		): Promise<WatchlistAddResult | null> => {
			if (!token) return null;
			setLoading(true);
			setError(null);
			try {
				const res = await fetch("/api/trakt/watchlist/add", {
					method: "POST",
					headers: {
						Authorization: `Bearer ${token}`,
						"Content-Type": "application/json",
					},
					body: JSON.stringify({ items }),
				});
				if (!res.ok) throw new Error(`HTTP ${res.status}`);
				const data = (await res.json()) as WatchlistAddResult & { newToken?: string };
				if (data.newToken) updateStoredToken(data.newToken);
				return data;
			} catch (e) {
				setError(e instanceof Error ? e.message : "Unknown error");
				return null;
			} finally {
				setLoading(false);
			}
		},
		[token],
	);

	return { add, loading, error };
}
