/** MDBList media info response from /{provider}/{type}/{id} */
export interface MdblistMediaInfo {
	title: string;
	year: number;
	released: string | null;
	released_digital: string | null;
	description: string;
	runtime: number | null;
	score: number;
	score_average: number;
	type: "movie" | "show";
	ids: MdblistIds;
	ratings: MdblistRating[];
	streams: MdblistStream[];
	watch_providers: MdblistWatchProvider[];
	language: string | null;
	spoken_language: string | null;
	country: string | null;
	certification: string | null;
	commonsense: number | null;
	age_rating: number | null;
	status: string | null;
	trailer: string | null;
	poster: string | null;
	backdrop: string | null;
	updated: string;
}

export interface MdblistIds {
	mdblist: number;
	imdb: string | null;
	tmdb: number | null;
	trakt: number | null;
	tvdb: number | null;
	mal: number | null;
}

export interface MdblistRating {
	source: string;
	value: number;
	score: number;
	votes: number;
	url?: string;
}

export interface MdblistStream {
	id: number;
	name: string;
}

export interface MdblistWatchProvider {
	id: number;
	name: string;
}

/** MDBList search response item */
export interface MdblistSearchResult {
	title: string;
	year: number;
	score: number;
	score_average: number;
	type: "movie" | "show";
	ids: {
		imdbid: string | null;
		tmdbid: number | null;
		traktid: number | null;
		malid: number | null;
		tvdbid: number | null;
	};
}

/** MDBList search response */
export interface MdblistSearchResponse {
	search: MdblistSearchResult[];
	total: number;
}

/** MDBList user list metadata */
export interface MdblistUserList {
	id: number;
	user_id: number;
	user_name: string;
	name: string;
	slug: string;
	description: string;
	mediatype: "movie" | "show";
	items: number;
	likes: number | null;
	type: string;
	dynamic: boolean;
	private: boolean;
	last_updated_at: string;
}

/** MDBList top/public list metadata */
export interface MdblistTopList {
	id: number;
	user_id: number;
	user_name: string;
	name: string;
	slug: string;
	description: string;
	mediatype: "movie" | "show";
	items: number;
	likes: number | null;
}

/** MDBList watchlist item */
export interface MdblistWatchlistItem {
	id: number;
	rank: number;
	adult: boolean;
	title: string;
	imdb_id: string | null;
	tvdb_id: number | null;
	mediatype: "movie" | "show";
	release_year: number | null;
	ids: {
		mdblist: number;
		imdb: string | null;
		tmdb: number | null;
		tvdb: number | null;
	};
}
