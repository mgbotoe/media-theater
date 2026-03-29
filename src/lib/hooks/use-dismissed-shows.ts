"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "./use-auth";

interface DismissedShow {
	tmdbId: number;
	dismissedAt: number;
	updatedAt: number;
	deletedAt: number | null;
}

export function useDismissedShows() {
	const [items, setItems] = useState<DismissedShow[]>([]);
	const [loaded, setLoaded] = useState(false);
	const { token, isAuthenticated } = useAuth();

	// Pull from Turso on mount
	useEffect(() => {
		if (!token || !isAuthenticated) {
			setLoaded(true);
			return;
		}

		let cancelled = false;

		async function pull() {
			try {
				const res = await fetch("/api/sync/dismissed-shows?since=0&includeTrakt=true", {
					headers: {
						Authorization: `Bearer ${token}`,
						"X-Trakt-Token": token!,
					},
				});
				if (!res.ok || cancelled) return;
				const data = (await res.json()) as { items: DismissedShow[] };
				if (!cancelled && data.items.length > 0) {
					setItems(data.items);
				}
			} catch {
				// Silent fail
			} finally {
				if (!cancelled) setLoaded(true);
			}
		}

		pull();
		return () => {
			cancelled = true;
		};
	}, [token, isAuthenticated]);

	const dismissedIds = useMemo(
		() => new Set(items.filter((i) => !i.deletedAt).map((i) => i.tmdbId)),
		[items],
	);

	const dismiss = useCallback(
		(tmdbId: number) => {
			const now = Date.now();
			const entry: DismissedShow = {
				tmdbId,
				dismissedAt: now,
				updatedAt: now,
				deletedAt: null,
			};

			// Optimistic update
			setItems((prev) => {
				const updated = prev.filter((i) => i.tmdbId !== tmdbId);
				updated.push(entry);
				return updated;
			});

			// Push to server
			if (token && isAuthenticated) {
				fetch("/api/sync/dismissed-shows", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${token}`,
					},
					body: JSON.stringify({ items: [entry], accessToken: token }),
				}).catch(() => {});
			}
		},
		[token, isAuthenticated],
	);

	const restore = useCallback(
		(tmdbId: number) => {
			const now = Date.now();

			// Optimistic update
			setItems((prev) =>
				prev.map((i) => (i.tmdbId === tmdbId ? { ...i, deletedAt: now, updatedAt: now } : i)),
			);

			// Push restore to server
			if (token && isAuthenticated) {
				const existing = items.find((i) => i.tmdbId === tmdbId);
				if (!existing) return;

				fetch("/api/sync/dismissed-shows", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${token}`,
					},
					body: JSON.stringify({
						items: [{ ...existing, deletedAt: now, updatedAt: now }],
						accessToken: token,
					}),
				}).catch(() => {});
			}
		},
		[token, isAuthenticated, items],
	);

	const dismissedList = useMemo(() => items.filter((i) => !i.deletedAt), [items]);

	return { dismissedIds, dismiss, restore, dismissedList, loaded };
}
