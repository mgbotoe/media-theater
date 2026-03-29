import type {
	MdblistMediaInfo,
	MdblistSearchResponse,
	MdblistTopList,
	MdblistUserList,
	MdblistWatchlistItem,
} from "@/types/mdblist";
import { CACHE_MDBLIST } from "@/lib/config";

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
		const res = await fetch(url, { next: { revalidate: CACHE_MDBLIST } });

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

/** Get all user's lists */
export async function getUserLists(): Promise<MdblistUserList[] | null> {
	return fetchMdblist<MdblistUserList[]>("/lists/user");
}

/** Get items from a specific list — MDBList returns { movies: [], shows: [] } */
export async function getListItems(
	listId: number,
	params?: { limit?: number; offset?: number; sort?: string },
): Promise<MdblistWatchlistItem[] | null> {
	const queryParams: Record<string, string> = {};
	if (params?.limit) queryParams.limit = String(params.limit);
	if (params?.offset) queryParams.offset = String(params.offset);
	if (params?.sort) queryParams.sort = params.sort;

	const result = await fetchMdblist<{
		movies: MdblistWatchlistItem[];
		shows: MdblistWatchlistItem[];
	}>(`/lists/${listId}/items`, queryParams);

	if (!result) return null;
	return [...(result.movies || []), ...(result.shows || [])];
}

/** Batch-fetch MDBList info for multiple TMDB IDs (concurrent with limit) */
export async function batchGetByTmdbIds(
	type: "movie" | "tv",
	tmdbIds: number[],
): Promise<Map<number, MdblistMediaInfo>> {
	const results = new Map<number, MdblistMediaInfo>();
	const BATCH_SIZE = 5;

	for (let i = 0; i < tmdbIds.length; i += BATCH_SIZE) {
		const batch = tmdbIds.slice(i, i + BATCH_SIZE);
		const batchResults = await Promise.all(
			batch.map((id) => getMediaByTmdbId(type, id).then((data) => ({ id, data }))),
		);
		for (const { id, data } of batchResults) {
			if (data) results.set(id, data);
		}
	}

	return results;
}

/** Get top public lists from MDBList */
export async function getTopLists(limit: number = 10): Promise<MdblistTopList[] | null> {
	return fetchMdblist<MdblistTopList[]>("/lists/top", { limit: String(limit) });
}
