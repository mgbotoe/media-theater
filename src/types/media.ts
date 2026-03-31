/** Unified media title combining MDBList + TMDB data */
export interface MediaTitle {
	/** Slug ID: "movie-550" or "tv-1396" */
	id: string;
	title: string;
	originalTitle: string;
	overview: string;
	tagline: string | null;
	mediaType: "movie" | "tv";

	/** Release date (YYYY-MM-DD) */
	releaseDate: string | null;
	year: number | null;
	runtime: number | null;

	/** TMDB images */
	posterPath: string | null;
	backdropPath: string | null;

	/** Genre names */
	genres: string[];

	/** IDs across services */
	ids: MediaIds;

	/** Multi-source ratings from MDBList */
	ratings: Rating[];
	/** MDBList aggregate score (0-100) */
	score: number | null;
	scoreAverage: number | null;

	/** Cast members (from TMDB) */
	cast: CastMember[];

	/** Streaming availability */
	streams: StreamingService[];

	/** Content info */
	certification: string | null;
	status: string | null;
	language: string | null;

	/** YouTube trailer URL from MDBList */
	trailer: string | null;

	/** Director(s) for movies, creator(s) for TV */
	directors: { name: string; id: number }[];

	/** Budget in USD (movies only) */
	budget: number | null;
	/** Revenue in USD (movies only) */
	revenue: number | null;

	/** Collection/franchise (movies only) */
	collection: { id: number; name: string } | null;
}

export interface MediaIds {
	tmdb: number | null;
	imdb: string | null;
	trakt: number | null;
	tvdb: number | null;
	mal: number | null;
}

export interface Rating {
	source: string;
	value: number | null;
	score: number | null;
	votes: number | null;
	url?: string;
}

export interface CastMember {
	name: string;
	character: string;
	profilePath: string | null;
	personId: number;
	order: number;
}

export interface StreamingService {
	id: number;
	name: string;
}

/** Extended card for person filmography — includes role info */
export interface PersonCredit extends MediaCard {
	/** Character name (for cast) or job title (for crew) */
	role: string | null;
	/** "cast" or "crew" */
	creditType: "cast" | "crew";
}

/** Minimal card data for poster grids */
export interface MediaCard {
	id: string;
	title: string;
	posterPath: string | null;
	backdropPath?: string | null;
	year: number | null;
	mediaType: "movie" | "tv";
	score: number | null;
	genres: string[];
	overview?: string;
	ratings?: Rating[];
	/** Full release date string (YYYY-MM-DD) for recency badges */
	releaseDate?: string | null;
	/** Content rating (PG-13, R, TV-MA, etc.) */
	certification?: string | null;
	/** Whether this is Japanese animation (anime) */
	isAnime?: boolean;
}
