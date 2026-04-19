import { withConcurrencyLimit } from "@/lib/api-concurrency";
import { CACHE_TMDB_DEFAULT, CACHE_TMDB_LONG, TMDB_LANGUAGE, TMDB_TIMEOUT_MS } from "@/lib/config";
import type {
	TmdbCreditsResponse,
	TmdbFindResponse,
	TmdbImagesResponse,
	TmdbMovieDetails,
	TmdbMovieListItem,
	TmdbPaginatedResponse,
	TmdbTvDetails,
	TmdbTvListItem,
	TmdbWatchProvidersResponse,
} from "@/types/tmdb";

const TMDB_BASE = "https://api.themoviedb.org/3";

// In-flight request deduplication — coalesces concurrent fetches to the same URL
const inflight = new Map<string, Promise<unknown>>();

function getApiKey(): string {
	const key = process.env.TMDB_API_KEY;
	if (!key) throw new Error("TMDB_API_KEY is not set");
	return key;
}

// Note: Using api_key query param (v3 auth) because the project has a v3 key.
// v4 Bearer token auth is preferred but requires a different key type.
// This is server-side only — never exposed to the browser.
export async function fetchTmdb<T>(
	path: string,
	params?: Record<string, string>,
	revalidate: number = CACHE_TMDB_DEFAULT,
): Promise<T> {
	const url = new URL(`${TMDB_BASE}${path}`);
	url.searchParams.set("api_key", getApiKey());
	url.searchParams.set("language", TMDB_LANGUAGE);
	if (params) {
		for (const [key, value] of Object.entries(params)) {
			url.searchParams.set(key, value);
		}
	}

	const urlString = url.toString();

	// Return existing in-flight promise if one exists for this URL
	const existing = inflight.get(urlString);
	if (existing) return existing as Promise<T>;

	const promise = withConcurrencyLimit("tmdb", async () => {
		const res = await fetch(urlString, {
			next: { revalidate },
			signal: AbortSignal.timeout(TMDB_TIMEOUT_MS),
		});

		if (!res.ok) {
			throw new Error(`TMDB error ${res.status}: ${path}`);
		}

		return (await res.json()) as T;
	});

	inflight.set(urlString, promise);
	// Clean up on settle — use then/catch instead of finally to avoid unhandled rejection
	promise.then(
		() => inflight.delete(urlString),
		() => inflight.delete(urlString),
	);

	return promise;
}

/** Get trending movies */
export async function getTrendingMovies(
	timeWindow: "day" | "week" = "week",
	page: number = 1,
): Promise<TmdbPaginatedResponse<TmdbMovieListItem>> {
	return fetchTmdb(`/trending/movie/${timeWindow}`, { page: String(page) });
}

/** Get trending TV shows */
export async function getTrendingTv(
	timeWindow: "day" | "week" = "week",
	page: number = 1,
): Promise<TmdbPaginatedResponse<TmdbTvListItem>> {
	return fetchTmdb(`/trending/tv/${timeWindow}`, { page: String(page) });
}

/** Get popular movies */
export async function getPopularMovies(
	page: number = 1,
): Promise<TmdbPaginatedResponse<TmdbMovieListItem>> {
	return fetchTmdb("/movie/popular", { page: String(page) });
}

/** Get now playing movies (new releases) */
export async function getNowPlayingMovies(
	page: number = 1,
): Promise<TmdbPaginatedResponse<TmdbMovieListItem>> {
	return fetchTmdb("/movie/now_playing", { page: String(page) });
}

/** Get top rated movies */
export async function getTopRatedMovies(
	page: number = 1,
): Promise<TmdbPaginatedResponse<TmdbMovieListItem>> {
	return fetchTmdb("/movie/top_rated", { page: String(page) });
}

/** Get top rated TV shows */
export async function getTopRatedTv(
	page: number = 1,
): Promise<TmdbPaginatedResponse<TmdbTvListItem>> {
	return fetchTmdb("/tv/top_rated", { page: String(page) });
}

/** Get upcoming movies */
export async function getUpcomingMovies(
	page: number = 1,
): Promise<TmdbPaginatedResponse<TmdbMovieListItem>> {
	return fetchTmdb("/movie/upcoming", { page: String(page) });
}

/** Lightweight fetch — just poster path for a title */
export async function getTitlePoster(type: "movie" | "tv", id: number): Promise<string | null> {
	try {
		const data = await fetchTmdb<{ poster_path: string | null }>(
			`/${type}/${id}`,
			undefined,
			86400,
		);
		return data.poster_path;
	} catch {
		return null;
	}
}

/** Get TV shows airing in the next 7 days */
export async function getOnTheAirTv(
	page: number = 1,
): Promise<TmdbPaginatedResponse<TmdbTvListItem>> {
	return fetchTmdb("/tv/on_the_air", { page: String(page) });
}

/** Get TV season details with episodes */
export async function getTvSeasonDetails(
	tvId: number,
	seasonNumber: number,
): Promise<import("@/types/tmdb").TmdbSeasonDetails> {
	return fetchTmdb(`/tv/${tvId}/season/${seasonNumber}`, undefined, 3600);
}

/** Get movie details */
export async function getMovieDetails(id: number): Promise<TmdbMovieDetails> {
	return fetchTmdb(`/movie/${id}`, { append_to_response: "release_dates" }, CACHE_TMDB_LONG);
}

/** Get TV show details */
export async function getTvDetails(id: number): Promise<TmdbTvDetails> {
	return fetchTmdb(`/tv/${id}`, { append_to_response: "content_ratings" }, CACHE_TMDB_LONG);
}

/** Get title images (logos, posters, backdrops) */
export async function getTitleImages(
	type: "movie" | "tv",
	id: number,
): Promise<TmdbImagesResponse> {
	return fetchTmdb(`/${type}/${id}/images`, { include_image_language: "en,null" }, CACHE_TMDB_LONG);
}

/** Get movie credits (cast + crew) */
export async function getMovieCredits(id: number): Promise<TmdbCreditsResponse> {
	return fetchTmdb(`/movie/${id}/credits`, undefined, CACHE_TMDB_LONG);
}

/** Get TV show credits */
export async function getTvCredits(id: number): Promise<TmdbCreditsResponse> {
	return fetchTmdb(`/tv/${id}/credits`, undefined, CACHE_TMDB_LONG);
}

/** Find TMDB entry by external ID (e.g., IMDb) */
export async function findByExternalId(
	externalId: string,
	source: "imdb_id" | "tvdb_id" = "imdb_id",
): Promise<TmdbFindResponse> {
	return fetchTmdb(`/find/${externalId}`, { external_source: source });
}

// Re-export discover/search functions from tmdb-discover.ts
export { discoverMovies, discoverTv, searchMulti } from "@/lib/tmdb-discover";

/** Get similar movies */
export async function getSimilarMovies(
	id: number,
	page: number = 1,
): Promise<TmdbPaginatedResponse<TmdbMovieListItem>> {
	return fetchTmdb(`/movie/${id}/similar`, { page: String(page) });
}

/** Get similar TV shows */
export async function getSimilarTv(
	id: number,
	page: number = 1,
): Promise<TmdbPaginatedResponse<TmdbTvListItem>> {
	return fetchTmdb(`/tv/${id}/similar`, { page: String(page) });
}

/** Get movie recommendations */
export async function getMovieRecommendations(
	id: number,
	page: number = 1,
): Promise<TmdbPaginatedResponse<TmdbMovieListItem>> {
	return fetchTmdb(`/movie/${id}/recommendations`, { page: String(page) });
}

/** Get TV show recommendations */
export async function getTvRecommendations(
	id: number,
	page: number = 1,
): Promise<TmdbPaginatedResponse<TmdbTvListItem>> {
	return fetchTmdb(`/tv/${id}/recommendations`, { page: String(page) });
}

/** Get person details */
export async function getPersonDetails(
	id: number,
): Promise<import("@/types/tmdb").TmdbPersonDetails> {
	return fetchTmdb(`/person/${id}`, undefined, CACHE_TMDB_LONG);
}

/** Get person combined credits (movies + TV) */
export async function getPersonCombinedCredits(
	id: number,
): Promise<import("@/types/tmdb").TmdbCombinedCreditsResponse> {
	return fetchTmdb(`/person/${id}/combined_credits`, undefined, CACHE_TMDB_LONG);
}

/** Get person profile images (multiple headshots). */
export async function getPersonImages(id: number): Promise<{
	profiles: { file_path: string; aspect_ratio: number; width: number; height: number }[];
}> {
	return fetchTmdb(`/person/${id}/images`, undefined, CACHE_TMDB_LONG);
}

/** Get videos (trailers, teasers, etc.) for a title */
export async function getTitleVideos(
	type: "movie" | "tv",
	id: number,
): Promise<import("@/types/tmdb").TmdbVideosResponse> {
	return fetchTmdb(`/${type}/${id}/videos`, undefined, CACHE_TMDB_LONG);
}

/** Get watch providers for a movie */
export async function getMovieWatchProviders(id: number): Promise<TmdbWatchProvidersResponse> {
	return fetchTmdb(`/movie/${id}/watch/providers`, undefined, CACHE_TMDB_LONG);
}

/** Get watch providers for a TV show */
export async function getTvWatchProviders(id: number): Promise<TmdbWatchProvidersResponse> {
	return fetchTmdb(`/tv/${id}/watch/providers`, undefined, CACHE_TMDB_LONG);
}
