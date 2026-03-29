"use client";

import { useEffect, useState } from "react";
import { useAuth } from "./use-auth";
import type { DiaryEntry } from "./use-diary";

/**
 * Fetches ALL diary entries from Turso for stats pages.
 * Works for authenticated users (own data) and public visitors (owner's data via PUBLIC_USER_ID).
 */
export function useStatsDiary() {
	const [entries, setEntries] = useState<DiaryEntry[]>([]);
	const [loaded, setLoaded] = useState(false);
	const { token } = useAuth();

	useEffect(() => {
		let cancelled = false;

		async function fetchFromTurso() {
			try {
				const headers: Record<string, string> = {};
				if (token) headers.Authorization = `Bearer ${token}`;

				const res = await fetch("/api/sync/diary?since=0", { headers });
				if (!res.ok) throw new Error("fetch failed");

				const { items } = (await res.json()) as { items: DiaryEntry[] };
				if (!cancelled) {
					const active = items
						.filter((e) => !e.deletedAt)
						.sort((a, b) => new Date(b.watchedAt).getTime() - new Date(a.watchedAt).getTime());
					setEntries(active);
				}
			} catch {
				// silent — public mode may not have data
			} finally {
				if (!cancelled) setLoaded(true);
			}
		}

		fetchFromTurso();
		return () => {
			cancelled = true;
		};
	}, [token]);

	return { entries, loaded };
}
