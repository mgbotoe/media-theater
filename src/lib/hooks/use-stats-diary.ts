"use client";

import { useEffect, useState } from "react";
import { useAuth } from "./use-auth";
import type { DiaryEntry } from "./use-diary";

/**
 * Fetches ALL diary entries from Turso for stats pages.
 * Unlike useDiary() which reads from localStorage (may be capped),
 * this always fetches the complete history from the database.
 */
export function useStatsDiary() {
	const [entries, setEntries] = useState<DiaryEntry[]>([]);
	const [loaded, setLoaded] = useState(false);
	const { token, isAuthenticated } = useAuth();

	useEffect(() => {
		if (!isAuthenticated || !token) {
			// Fall back to localStorage for unauthenticated users
			try {
				const raw = localStorage.getItem("cinevault-diary");
				if (raw) {
					const parsed = JSON.parse(raw) as DiaryEntry[];
					setEntries(parsed.filter((e) => !e.deletedAt));
				}
			} catch {}
			setLoaded(true);
			return;
		}

		let cancelled = false;

		async function fetchFromTurso() {
			try {
				const res = await fetch("/api/sync/diary?since=0", {
					headers: { Authorization: `Bearer ${token}` },
				});
				if (!res.ok) throw new Error("fetch failed");

				const { items } = (await res.json()) as { items: DiaryEntry[] };
				if (!cancelled) {
					const active = items
						.filter((e) => !e.deletedAt)
						.sort((a, b) => new Date(b.watchedAt).getTime() - new Date(a.watchedAt).getTime());
					setEntries(active);
				}
			} catch {
				// Fallback to localStorage
				try {
					const raw = localStorage.getItem("cinevault-diary");
					if (raw && !cancelled) {
						const parsed = JSON.parse(raw) as DiaryEntry[];
						setEntries(parsed.filter((e) => !e.deletedAt));
					}
				} catch {}
			} finally {
				if (!cancelled) setLoaded(true);
			}
		}

		fetchFromTurso();
		return () => {
			cancelled = true;
		};
	}, [isAuthenticated, token]);

	return { entries, loaded };
}
