import { withConcurrencyLimit } from "@/lib/api-concurrency";
import { CACHE_MDBLIST } from "@/lib/config";
import type {
	MdblistMediaInfo,
	MdblistTopList,
	MdblistUserList,
	MdblistWatchlistItem,
} from "@/types/mdblist";

const MDBLIST_BASE = "https://api.mdblist.com";

// In-flight request deduplication — coalesces concurrent fetches to the same URL
const inflight = new Map<string, Promise<unknown>>();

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
	const url = buildUrl(path, params);

	// Return existing in-flight promise if one exists for this URL
	const existing = inflight.get(url);
	if (existing) return existing as Promise<T | null>;

	const promise = withConcurrencyLimit("mdblist", async () => {
		try {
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
	});

	inflight.set(url, promise);
	// Clean up on settle — use then/catch instead of finally to avoid unhandled rejection
	promise.then(
		() => inflight.delete(url),
		() => inflight.delete(url),
	);

	return promise;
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

/** Get media info by MAL ID (for anime → TMDB mapping) */
export async function getMediaByMalId(malId: number): Promise<MdblistMediaInfo | null> {
	return fetchMdblist<MdblistMediaInfo>(`/mal/show/${malId}`);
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

/** Get top public lists from MDBList */
export async function getTopLists(limit: number = 10): Promise<MdblistTopList[] | null> {
	return fetchMdblist<MdblistTopList[]>("/lists/top", { limit: String(limit) });
}
