export interface TraktOAuthToken {
	access_token: string;
	token_type: string;
	expires_in: number;
	refresh_token: string;
	scope: string;
	created_at: number;
}

export interface TraktSeasonProgress {
	number: number;
	title: string;
	aired: number;
	completed: number;
}

export interface TraktNextEpisode {
	season: number;
	number: number;
	title: string;
	ids: {
		trakt: number;
		tvdb: number | null;
		imdb: string | null;
		tmdb: number | null;
	};
}

export interface TraktWatchedProgress {
	aired: number;
	completed: number;
	last_watched_at: string | null;
	next_episode: TraktNextEpisode | null;
	seasons: TraktSeasonProgress[];
}

export interface TraktIdMapping {
	tmdbId: number;
	traktId: number;
}

export interface TraktHistoryItem {
	id: number;
	watched_at: string;
	action: string;
	type: "movie" | "episode";
	movie?: {
		title: string;
		year: number;
		ids: {
			trakt: number;
			slug: string;
			imdb: string | null;
			tmdb: number | null;
		};
	};
	episode?: {
		season: number;
		number: number;
		title: string;
		ids: {
			trakt: number;
			tvdb: number | null;
			imdb: string | null;
			tmdb: number | null;
		};
	};
	show?: {
		title: string;
		year: number;
		ids: {
			trakt: number;
			slug: string;
			imdb: string | null;
			tmdb: number | null;
		};
	};
}

/** Trakt `/users/{id}/stats` response */
export interface TraktUserStats {
	movies: { plays: number; watched: number; minutes: number; collected: number; ratings: number };
	shows: { watched: number; collected: number; ratings: number };
	seasons: { ratings: number };
	episodes: { plays: number; watched: number; minutes: number; collected: number; ratings: number };
	ratings: { total: number };
}

/** Trakt `/sync/last-activities` response — timestamps of last activity per category */
export interface TraktLastActivities {
	all: string;
	movies: {
		watched_at: string;
		collected_at: string;
		rated_at: string;
		watchlisted_at: string;
	};
	episodes: {
		watched_at: string;
		collected_at: string;
		rated_at: string;
		watchlisted_at: string;
	};
	shows: {
		rated_at: string;
		watchlisted_at: string;
	};
}
