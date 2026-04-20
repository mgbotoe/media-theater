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
		withOriginalLanguage?: string;
		withKeywords?: string;
		/** Filter by person ID in director/crew role (TMDB with_crew param) */
		withCrew?: number;
		/** Filter by person ID in cast (TMDB with_cast param) */
		withCast?: number;
		/** Filter by production company ID (TMDB with_companies param) */
		withCompanies?: number;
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
	if (filters.withOriginalLanguage) params.with_original_language = filters.withOriginalLanguage;
	if (filters.withKeywords) params.with_keywords = filters.withKeywords;
	if (filters.withCrew !== undefined) params.with_crew = String(filters.withCrew);
	if (filters.withCast !== undefined) params.with_cast = String(filters.withCast);
	if (filters.withCompanies !== undefined) params.with_companies = String(filters.withCompanies);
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
		withOriginalLanguage?: string;
		withKeywords?: string;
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
	if (filters.withOriginalLanguage) params.with_original_language = filters.withOriginalLanguage;
	if (filters.withKeywords) params.with_keywords = filters.withKeywords;
	return fetchTmdb("/discover/tv", params);
}

/** Search across movies, TV shows, and people */
export async function searchMulti(
	query: string,
	page: number = 1,
): Promise<TmdbPaginatedResponse<import("@/types/tmdb").TmdbMultiSearchResult>> {
	return fetchTmdb("/search/multi", { query, page: String(page) }, 600);
}

// ── Anime Discover Helpers ─────────────────────────────────────────

const ANIME_DEFAULTS = {
	withGenres: "16",
	withOriginalLanguage: "ja",
} as const;

/** Discover anime movies (Japanese Animation) */
export function discoverAnimeMovies(
	filters: Parameters<typeof discoverMovies>[0] = {},
): ReturnType<typeof discoverMovies> {
	return discoverMovies({ ...ANIME_DEFAULTS, ...filters });
}

/** Discover anime TV shows (Japanese Animation) */
export function discoverAnimeTv(
	filters: Parameters<typeof discoverTv>[0] = {},
): ReturnType<typeof discoverTv> {
	return discoverTv({ ...ANIME_DEFAULTS, ...filters });
}
