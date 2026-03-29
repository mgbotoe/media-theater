import { traktHeaders } from "./trakt";

const TRAKT_BASE = "https://api.trakt.tv";
const SECTION = "progress_watched";

/** Hide a show from Trakt progress (drop it) */
export async function hideShowOnTrakt(traktId: number, accessToken: string): Promise<boolean> {
	try {
		const res = await fetch(`${TRAKT_BASE}/users/hidden/${SECTION}`, {
			method: "POST",
			headers: traktHeaders(accessToken),
			body: JSON.stringify({ shows: [{ ids: { trakt: traktId } }] }),
		});
		return res.ok;
	} catch {
		return false;
	}
}

/** Unhide a show from Trakt progress (restore it) */
export async function unhideShowOnTrakt(traktId: number, accessToken: string): Promise<boolean> {
	try {
		const res = await fetch(`${TRAKT_BASE}/users/hidden/${SECTION}/remove`, {
			method: "POST",
			headers: traktHeaders(accessToken),
			body: JSON.stringify({ shows: [{ ids: { trakt: traktId } }] }),
		});
		return res.ok;
	} catch {
		return false;
	}
}

interface TraktHiddenItem {
	show: {
		title: string;
		year: number;
		ids: { trakt: number; tmdb: number | null };
	};
}

/** Get all shows hidden from Trakt progress */
export async function getTraktHiddenShows(
	accessToken: string,
): Promise<{ traktId: number; tmdbId: number | null; title: string }[]> {
	try {
		const results: { traktId: number; tmdbId: number | null; title: string }[] = [];
		let page = 1;
		let totalPages = 1;

		while (page <= totalPages) {
			const res = await fetch(
				`${TRAKT_BASE}/users/hidden/${SECTION}?page=${page}&limit=100&type=show`,
				{ headers: traktHeaders(accessToken) },
			);
			if (!res.ok) break;

			totalPages = Number(res.headers.get("x-pagination-page-count") || "1");
			const items = (await res.json()) as TraktHiddenItem[];

			for (const item of items) {
				results.push({
					traktId: item.show.ids.trakt,
					tmdbId: item.show.ids.tmdb,
					title: item.show.title,
				});
			}
			page++;
		}

		return results;
	} catch {
		return [];
	}
}
