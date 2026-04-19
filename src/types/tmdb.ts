/** TMDB trending/discover response */
export interface TmdbPaginatedResponse<T> {
	page: number;
	results: T[];
	total_pages: number;
	total_results: number;
}

/** TMDB movie from trending/discover endpoints */
export interface TmdbMovieListItem {
	id: number;
	title: string;
	original_title: string;
	overview: string;
	poster_path: string | null;
	backdrop_path: string | null;
	genre_ids: number[];
	vote_average: number;
	vote_count: number;
	popularity: number;
	release_date: string;
	original_language: string;
	adult: boolean;
	video: boolean;
}

/** TMDB TV show from trending/discover endpoints */
export interface TmdbTvListItem {
	id: number;
	name: string;
	original_name: string;
	overview: string;
	poster_path: string | null;
	backdrop_path: string | null;
	genre_ids: number[];
	vote_average: number;
	vote_count: number;
	popularity: number;
	first_air_date: string;
	original_language: string;
	origin_country: string[];
}

/** TMDB full movie details */
export interface TmdbMovieDetails {
	id: number;
	title: string;
	original_title: string;
	overview: string;
	tagline: string;
	poster_path: string | null;
	backdrop_path: string | null;
	genres: { id: number; name: string }[];
	runtime: number | null;
	release_date: string;
	vote_average: number;
	vote_count: number;
	popularity: number;
	budget: number;
	revenue: number;
	status: string;
	original_language: string;
	production_countries: { iso_3166_1: string; name: string }[];
	production_companies: { id: number; name: string; logo_path: string | null }[];
	adult: boolean;
	imdb_id: string | null;
	/** Appended via append_to_response=release_dates */
	release_dates?: {
		results: {
			iso_3166_1: string;
			release_dates: { certification: string; type: number }[];
		}[];
	};
	belongs_to_collection: {
		id: number;
		name: string;
		poster_path: string | null;
		backdrop_path: string | null;
	} | null;
	/** Appended via append_to_response=credits */
	credits?: {
		cast: TmdbCastMember[];
		crew: TmdbCrewMember[];
	};
}

/** TMDB full TV show details */
export interface TmdbTvDetails {
	id: number;
	name: string;
	original_name: string;
	overview: string;
	tagline: string;
	poster_path: string | null;
	backdrop_path: string | null;
	genres: { id: number; name: string }[];
	episode_run_time: number[];
	first_air_date: string;
	last_air_date: string;
	vote_average: number;
	vote_count: number;
	popularity: number;
	status: string;
	number_of_seasons: number;
	number_of_episodes: number;
	original_language: string;
	origin_country: string[];
	type: string;
	created_by: { id: number; name: string; profile_path: string | null }[];
	/** Appended via append_to_response=content_ratings */
	content_ratings?: {
		results: { iso_3166_1: string; rating: string }[];
	};
}

/** TMDB credits response */
export interface TmdbCreditsResponse {
	id: number;
	cast: TmdbCastMember[];
	crew: TmdbCrewMember[];
}

export interface TmdbCastMember {
	id: number;
	name: string;
	character: string;
	profile_path: string | null;
	order: number;
	known_for_department: string;
}

export interface TmdbCrewMember {
	id: number;
	name: string;
	job: string;
	department: string;
	profile_path: string | null;
}

/** TMDB find by external ID response */
export interface TmdbFindResponse {
	movie_results: TmdbMovieListItem[];
	tv_results: TmdbTvListItem[];
}

/** TMDB multi-search result (movie, tv, or person) */
export interface TmdbMultiSearchResult {
	id: number;
	media_type: "movie" | "tv" | "person";
	title?: string;
	name?: string;
	original_title?: string;
	original_name?: string;
	overview?: string;
	poster_path: string | null;
	backdrop_path: string | null;
	genre_ids?: number[];
	vote_average?: number;
	vote_count?: number;
	popularity: number;
	release_date?: string;
	first_air_date?: string;
	original_language?: string;
	adult?: boolean;
}

/** TMDB watch provider data */
export interface TmdbWatchProvidersResponse {
	id: number;
	results: Record<string, TmdbRegionProviders>;
}

export interface TmdbRegionProviders {
	link: string;
	flatrate?: TmdbWatchProvider[];
	rent?: TmdbWatchProvider[];
	buy?: TmdbWatchProvider[];
	free?: TmdbWatchProvider[];
}

export interface TmdbWatchProvider {
	provider_id: number;
	provider_name: string;
	logo_path: string;
	display_priority: number;
}

/** TMDB images response */
export interface TmdbImagesResponse {
	id: number;
	logos: TmdbImage[];
	posters: TmdbImage[];
	backdrops: TmdbImage[];
}

export interface TmdbImage {
	file_path: string;
	width: number;
	height: number;
	aspect_ratio: number;
	vote_average: number;
	vote_count: number;
	iso_639_1: string | null;
}

/** TMDB TV season details */
export interface TmdbSeasonDetails {
	id: number;
	season_number: number;
	name: string;
	overview: string;
	air_date: string | null;
	poster_path: string | null;
	episodes: TmdbEpisode[];
}

export interface TmdbEpisode {
	id: number;
	name: string;
	overview: string;
	episode_number: number;
	season_number: number;
	air_date: string | null;
	still_path: string | null;
	vote_average: number;
	runtime: number | null;
}

/** TMDB video (trailer, teaser, etc.) */
export interface TmdbVideo {
	id: string;
	key: string;
	name: string;
	site: string;
	type: string;
	official: boolean;
	published_at: string;
}

/** TMDB videos response */
export interface TmdbVideosResponse {
	id: number;
	results: TmdbVideo[];
}

/** TMDB "on the air" TV shows (airing in next 7 days) */
export interface TmdbOnTheAirResponse {
	page: number;
	results: TmdbTvListItem[];
	total_pages: number;
	total_results: number;
}

/** TMDB person details */
export interface TmdbPersonDetails {
	id: number;
	name: string;
	biography: string;
	birthday: string | null;
	deathday: string | null;
	place_of_birth: string | null;
	profile_path: string | null;
	known_for_department: string;
	also_known_as: string[];
	gender: number;
	popularity: number;
	imdb_id: string | null;
}

/** TMDB combined credits (movies + TV for a person) */
export interface TmdbCombinedCreditsResponse {
	id: number;
	cast: TmdbCombinedCreditCast[];
	crew: TmdbCombinedCreditCrew[];
}

export interface TmdbCombinedCreditCrew {
	id: number;
	media_type: "movie" | "tv";
	title?: string;
	name?: string;
	job: string;
	department: string;
	poster_path: string | null;
	vote_average?: number;
	vote_count?: number;
	genre_ids?: number[];
	overview?: string;
	release_date?: string;
	first_air_date?: string;
	popularity: number;
}

export interface TmdbCombinedCreditCast {
	id: number;
	media_type: "movie" | "tv";
	title?: string;
	name?: string;
	character?: string;
	order?: number;
	poster_path: string | null;
	vote_average?: number;
	vote_count?: number;
	genre_ids?: number[];
	overview?: string;
	release_date?: string;
	first_air_date?: string;
	popularity: number;
}
