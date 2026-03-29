"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "./use-auth";

interface DismissedShow {
	tmdbId: number;
	dismissedAt: number;
	updatedAt: number;
	deletedAt: number | null;
}

const STORAGE_KEY = "cinevault-dismissed-shows";

function loadDismissed(): DismissedShow[] {
	if (typeof window === "undefined") return [];
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		return raw ? (JSON.parse(raw) as DismissedShow[]) : [];
	} catch {
		return [];
	}
}

function saveDismissed(items: DismissedShow[]) {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function useDismissedShows() {
	const [items, setItems] = useState<DismissedShow[]>([]);
	const [loaded, setLoaded] = useState(false);
	const { token, isAuthenticated } = useAuth();

	// Load from localStorage
	useEffect(() => {
		setItems(loadDismissed());
		setLoaded(true);
	}, []);

	// Pull from Turso on mount
	useEffect(() => {
		if (!token || !isAuthenticated) return;

		async function pull() {
			try {
				const res = await fetch("/api/sync/dismissed-shows?since=0&includeTrakt=true", {
					headers: {
						Authorization: `Bearer ${token}`,
						"X-Trakt-Token": token!,
					},
				});
				if (!res.ok) return;
				const data = (await res.json()) as { items: DismissedShow[] };
				if (data.items.length > 0) {
					setItems((prev) => {
						const map = new Map<number, DismissedShow>();
						for (const item of prev) map.set(item.tmdbId, item);
						for (const item of data.items) {
							const existing = map.get(item.tmdbId);
							if (!existing || item.updatedAt > existing.updatedAt) {
								map.set(item.tmdbId, item);
							}
						}
						const merged = Array.from(map.values());
						saveDismissed(merged);
						return merged;
					});
				}
			} catch {
				// Silent fail
			}
		}

		pull();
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

			setItems((prev) => {
				const updated = prev.filter((i) => i.tmdbId !== tmdbId);
				updated.push(entry);
				saveDismissed(updated);
				return updated;
			});

			// Push to server (fire-and-forget)
			if (token && isAuthenticated) {
				const tokenRaw = localStorage.getItem("cinevault-trakt-token");
				const accessToken = tokenRaw
					? (JSON.parse(tokenRaw) as { access_token: string }).access_token
					: undefined;

				fetch("/api/sync/dismissed-shows", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${token}`,
					},
					body: JSON.stringify({ items: [entry], accessToken }),
				}).catch(() => {});
			}
		},
		[token, isAuthenticated],
	);

	const restore = useCallback(
		(tmdbId: number) => {
			const now = Date.now();
			setItems((prev) => {
				const updated = prev.map((i) =>
					i.tmdbId === tmdbId ? { ...i, deletedAt: now, updatedAt: now } : i,
				);
				saveDismissed(updated);
				return updated;
			});

			// Push restore to server
			if (token && isAuthenticated) {
				const existing = items.find((i) => i.tmdbId === tmdbId);
				if (!existing) return;

				const tokenRaw = localStorage.getItem("cinevault-trakt-token");
				const accessToken = tokenRaw
					? (JSON.parse(tokenRaw) as { access_token: string }).access_token
					: undefined;

				fetch("/api/sync/dismissed-shows", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${token}`,
					},
					body: JSON.stringify({
						items: [{ ...existing, deletedAt: now, updatedAt: now }],
						accessToken,
					}),
				}).catch(() => {});
			}
		},
		[token, isAuthenticated, items],
	);

	const dismissedList = useMemo(
		() => items.filter((i) => !i.deletedAt),
		[items],
	);

	return { dismissedIds, dismiss, restore, dismissedList, loaded };
}
