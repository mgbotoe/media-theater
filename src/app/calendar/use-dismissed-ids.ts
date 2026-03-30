import { useEffect, useState } from "react";

/** Fetch dismissed show TMDB IDs for filtering calendar episodes */
export function useDismissedShowIds(token: string | null): Set<number> {
	const [ids, setIds] = useState<Set<number>>(new Set());

	useEffect(() => {
		if (!token) return;

		async function load() {
			try {
				const res = await fetch("/api/sync/dismissed-shows?since=0", {
					headers: { Authorization: `Bearer ${token}` },
				});
				if (!res.ok) return;
				const { items } = (await res.json()) as {
					items: { tmdbId: number; deletedAt: number | null }[];
				};
				const active = new Set(items.filter((i) => !i.deletedAt).map((i) => i.tmdbId));
				setIds(active);
			} catch {
				// non-fatal
			}
		}

		load();
	}, [token]);

	return ids;
}
