export interface YearReviewData {
	year: number;
	totalPlays: number;
	totalMovies: number;
	totalTv: number;
	totalHours: number;
	firstWatch: WatchItem | null;
	lastWatch: WatchItem | null;
	monthlyPlays: number[];
	peakMonthIndex: number;
	dayOfWeekCounts: number[];
	hourCounts: number[];
	topMovies: RankedTitle[];
	topShows: RankedTitle[];
	genreBreakdown: GenreSlice[];
	topActors: ActorEntry[];
	ratingDistribution: RatingBucket[];
	avgRatingScore: number;
	highestRated: WatchItem | null;
	lowestRated: WatchItem | null;
	longestStreak: number;
	mostInOneDay: number;
	mostInOneDayDate: string | null;
	mostRewatched: RewatchedTitle | null;
	topGenreNames: string[];
	topRatedTitles: string[];
	avgRatingVerdict: "enthusiastic" | "moderate" | "critical";
}

export interface WatchItem {
	titleId: string;
	title: string;
	posterPath: string | null;
	watchedAt: string;
	rating: string;
	mediaType: "movie" | "tv";
}

export interface RankedTitle {
	titleId: string;
	title: string;
	posterPath: string | null;
	playCount: number;
	mediaType: "movie" | "tv";
}

export interface GenreSlice {
	name: string;
	count: number;
	hours: number;
}

export interface ActorEntry {
	name: string;
	count: number;
}

export interface RatingBucket {
	emoji: string;
	label: string;
	score: number;
	count: number;
}

export interface RewatchedTitle {
	title: string;
	count: number;
}
