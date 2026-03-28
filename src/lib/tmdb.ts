import type {
	TmdbCreditsResponse,
	TmdbFindResponse,
	TmdbMovieDetails,
	TmdbMovieListItem,
	TmdbMultiSearchResult,
	TmdbPaginatedResponse,
	TmdbTvDetails,
	TmdbTvListItem,
	TmdbWatchProvidersResponse,
} from "@/types/tmdb";

const TMDB_BASE = "https://api.themoviedb.org/3";

function getApiKey(): string {
	const key = process.env.TMDB_API_KEY;
	if (!key) throw new Error("TMDB_API_KEY is not set");
	return key;
}

// Note: Using api_key query param (v3 auth) because the project has a v3 key.
// v4 Bearer token auth is preferred but requires a different key type.
// This is server-side only — never exposed to the browser.
async function fetchTmdb<T>(
	path: string,
	params?: Record<string, string>,
	revalidate: number = 3600,
): Promise<T> {
	const url = new URL(`${TMDB_BASE}${path}`);
	url.searchParams.set("api_key", getApiKey());
	url.searchParams.set("language", "en-US");
	if (params) {
		for (const [key, value] of Object.entries(params)) {
			url.searchParams.set(key, value);
		}
	}

	const res = await fetch(url.toString(), {
		next: { revalidate },
	});

	if (!res.ok) {
		throw new Error(`TMDB error ${res.status}: ${path}`);
	}

	return (await res.json()) as T;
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
	return fetchTmdb(`/movie/${id}`, undefined, 86400);
}

/** Get TV show details */
export async function getTvDetails(id: number): Promise<TmdbTvDetails> {
	return fetchTmdb(`/tv/${id}`, undefined, 86400);
}

/** Get movie credits (cast + crew) */
export async function getMovieCredits(id: number): Promise<TmdbCreditsResponse> {
	return fetchTmdb(`/movie/${id}/credits`, undefined, 86400);
}

/** Get TV show credits */
export async function getTvCredits(id: number): Promise<TmdbCreditsResponse> {
	return fetchTmdb(`/tv/${id}/credits`, undefined, 86400);
}

/** Find TMDB entry by external ID (e.g., IMDb) */
export async function findByExternalId(
	externalId: string,
	source: "imdb_id" | "tvdb_id" = "imdb_id",
): Promise<TmdbFindResponse> {
	return fetchTmdb(`/find/${externalId}`, { external_source: source });
}

/** Search across movies, TV shows, and people */
export async function searchMulti(
	query: string,
	page: number = 1,
): Promise<TmdbPaginatedResponse<TmdbMultiSearchResult>> {
	return fetchTmdb("/search/multi", { query, page: String(page) }, 600);
}

/** Discover movies with filters */
export async function discoverMovies(
	filters: {
		page?: number;
		sortBy?: string;
		withGenres?: string;
		primaryReleaseYear?: number;
		voteAverageGte?: number;
		withWatchProviders?: string;
		watchRegion?: string;
	} = {},
): Promise<TmdbPaginatedResponse<TmdbMovieListItem>> {
	const params: Record<string, string> = {};
	if (filters.page) params.page = String(filters.page);
	if (filters.sortBy) params.sort_by = filters.sortBy;
	if (filters.withGenres) params.with_genres = filters.withGenres;
	if (filters.primaryReleaseYear) params.primary_release_year = String(filters.primaryReleaseYear);
	if (filters.voteAverageGte) params["vote_average.gte"] = String(filters.voteAverageGte);
	if (filters.withWatchProviders) params.with_watch_providers = filters.withWatchProviders;
	if (filters.watchRegion) params.watch_region = filters.watchRegion;
	return fetchTmdb("/discover/movie", params);
}

/** Discover TV shows with filters */
export async function discoverTv(
	filters: {
		page?: number;
		sortBy?: string;
		withGenres?: string;
		firstAirDateYear?: number;
		voteAverageGte?: number;
		withWatchProviders?: string;
		watchRegion?: string;
	} = {},
): Promise<TmdbPaginatedResponse<TmdbTvListItem>> {
	const params: Record<string, string> = {};
	if (filters.page) params.page = String(filters.page);
	if (filters.sortBy) params.sort_by = filters.sortBy;
	if (filters.withGenres) params.with_genres = filters.withGenres;
	if (filters.firstAirDateYear) params.first_air_date_year = String(filters.firstAirDateYear);
	if (filters.voteAverageGte) params["vote_average.gte"] = String(filters.voteAverageGte);
	if (filters.withWatchProviders) params.with_watch_providers = filters.withWatchProviders;
	if (filters.watchRegion) params.watch_region = filters.watchRegion;
	return fetchTmdb("/discover/tv", params);
}

/** Get watch providers for a movie */
export async function getMovieWatchProviders(id: number): Promise<TmdbWatchProvidersResponse> {
	return fetchTmdb(`/movie/${id}/watch/providers`, undefined, 86400);
}

/** Get watch providers for a TV show */
export async function getTvWatchProviders(id: number): Promise<TmdbWatchProvidersResponse> {
	return fetchTmdb(`/tv/${id}/watch/providers`, undefined, 86400);
}
