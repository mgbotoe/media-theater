import type {
	MdblistMediaInfo,
	MdblistSearchResponse,
	MdblistWatchlistItem,
} from "@/types/mdblist";

const MDBLIST_BASE = "https://api.mdblist.com";

function getApiKey(): string {
	const key = process.env.MDBLIST_API_KEY;
	if (!key) throw new Error("MDBLIST_API_KEY is not set");
	return key;
}

function buildUrl(path: string, params?: Record<string, string>): string {
	const url = new URL(`${MDBLIST_BASE}${path}`);
	url.searchParams.set("apikey", getApiKey());
	if (params) {
		for (const [key, value] of Object.entries(params)) {
			url.searchParams.set(key, value);
		}
	}
	return url.toString();
}

async function fetchMdblist<T>(path: string, params?: Record<string, string>): Promise<T | null> {
	try {
		const url = buildUrl(path, params);
		const res = await fetch(url, { next: { revalidate: 3600 } });

		if (!res.ok) {
			console.error(`MDBList error ${res.status}: ${path}`);
			return null;
		}

		return (await res.json()) as T;
	} catch (error) {
		console.error(`MDBList fetch failed: ${path}`, error);
		return null;
	}
}

/** Get media info by TMDB ID */
export async function getMediaByTmdbId(
	type: "movie" | "tv",
	tmdbId: number,
): Promise<MdblistMediaInfo | null> {
	const mdbType = type === "tv" ? "show" : "movie";
	return fetchMdblist<MdblistMediaInfo>(`/tmdb/${mdbType}/${tmdbId}`);
}

/** Get media info by IMDb ID */
export async function getMediaByImdbId(imdbId: string): Promise<MdblistMediaInfo | null> {
	return fetchMdblist<MdblistMediaInfo>(`/imdb/any/${imdbId}`);
}

/** Search MDBList for titles */
export async function searchTitles(
	query: string,
	type: "movie" | "show" | "any" = "any",
): Promise<MdblistSearchResponse | null> {
	return fetchMdblist<MdblistSearchResponse>(`/search/${type}`, { query });
}

/** Get user's watchlist */
export async function getWatchlist(): Promise<MdblistWatchlistItem[] | null> {
	const result = await fetchMdblist<MdblistWatchlistItem[]>("/lists/watchlist/items");
	return result;
}
