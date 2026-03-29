import { fetchTmdb } from "@/lib/tmdb";
import type { TmdbMovieListItem, TmdbPaginatedResponse, TmdbTvListItem } from "@/types/tmdb";

/** Discover movies with filters */
export async function discoverMovies(
	filters: {
		page?: number;
		sortBy?: string;
		withGenres?: string;
		primaryReleaseYear?: number;
		releaseDateGte?: string;
		releaseDateLte?: string;
		voteAverageGte?: number;
		voteCountGte?: number;
		voteCountLte?: number;
		withWatchProviders?: string;
		watchRegion?: string;
		withRuntimeGte?: number;
		withRuntimeLte?: number;
		certification?: string;
		certificationCountry?: string;
	} = {},
): Promise<TmdbPaginatedResponse<TmdbMovieListItem>> {
	const params: Record<string, string> = {};
	if (filters.page) params.page = String(filters.page);
	if (filters.sortBy) params.sort_by = filters.sortBy;
	if (filters.withGenres) params.with_genres = filters.withGenres;
	if (filters.primaryReleaseYear) params.primary_release_year = String(filters.primaryReleaseYear);
	if (filters.releaseDateGte) params["primary_release_date.gte"] = filters.releaseDateGte;
	if (filters.releaseDateLte) params["primary_release_date.lte"] = filters.releaseDateLte;
	if (filters.voteAverageGte) params["vote_average.gte"] = String(filters.voteAverageGte);
	if (filters.voteCountGte) params["vote_count.gte"] = String(filters.voteCountGte);
	if (filters.voteCountLte) params["vote_count.lte"] = String(filters.voteCountLte);
	if (filters.withWatchProviders) params.with_watch_providers = filters.withWatchProviders;
	if (filters.watchRegion) params.watch_region = filters.watchRegion;
	if (filters.withRuntimeGte) params["with_runtime.gte"] = String(filters.withRuntimeGte);
	if (filters.withRuntimeLte) params["with_runtime.lte"] = String(filters.withRuntimeLte);
	if (filters.certification) params.certification = filters.certification;
	if (filters.certificationCountry) params.certification_country = filters.certificationCountry;
	return fetchTmdb("/discover/movie", params);
}

/** Discover TV shows with filters */
export async function discoverTv(
	filters: {
		page?: number;
		sortBy?: string;
		withGenres?: string;
		firstAirDateYear?: number;
		airDateGte?: string;
		airDateLte?: string;
		voteAverageGte?: number;
		voteCountGte?: number;
		voteCountLte?: number;
		withWatchProviders?: string;
		watchRegion?: string;
		withRuntimeGte?: number;
		withRuntimeLte?: number;
	} = {},
): Promise<TmdbPaginatedResponse<TmdbTvListItem>> {
	const params: Record<string, string> = {};
	if (filters.page) params.page = String(filters.page);
	if (filters.sortBy) params.sort_by = filters.sortBy;
	if (filters.withGenres) params.with_genres = filters.withGenres;
	if (filters.firstAirDateYear) params.first_air_date_year = String(filters.firstAirDateYear);
	if (filters.airDateGte) params["first_air_date.gte"] = filters.airDateGte;
	if (filters.airDateLte) params["first_air_date.lte"] = filters.airDateLte;
	if (filters.voteAverageGte) params["vote_average.gte"] = String(filters.voteAverageGte);
	if (filters.voteCountGte) params["vote_count.gte"] = String(filters.voteCountGte);
	if (filters.voteCountLte) params["vote_count.lte"] = String(filters.voteCountLte);
	if (filters.withWatchProviders) params.with_watch_providers = filters.withWatchProviders;
	if (filters.watchRegion) params.watch_region = filters.watchRegion;
	if (filters.withRuntimeGte) params["with_runtime.gte"] = String(filters.withRuntimeGte);
	if (filters.withRuntimeLte) params["with_runtime.lte"] = String(filters.withRuntimeLte);
	return fetchTmdb("/discover/tv", params);
}

/** Search across movies, TV shows, and people */
export async function searchMulti(
	query: string,
	page: number = 1,
): Promise<TmdbPaginatedResponse<import("@/types/tmdb").TmdbMultiSearchResult>> {
	return fetchTmdb("/search/multi", { query, page: String(page) }, 600);
}
