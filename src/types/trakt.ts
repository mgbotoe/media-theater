export interface TraktOAuthToken {
	access_token: string;
	token_type: string;
	expires_in: number;
	refresh_token: string;
	scope: string;
	created_at: number;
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
