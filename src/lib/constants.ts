export const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

export const TMDB_POSTER_SIZES = {
	sm: "w185",
	md: "w342",
	lg: "w500",
	xl: "w780",
	original: "original",
} as const;

export const TMDB_BACKDROP_SIZES = {
	sm: "w300",
	md: "w780",
	lg: "w1280",
	original: "original",
} as const;

export const TMDB_PROFILE_SIZES = {
	sm: "w45",
	md: "w185",
	lg: "h632",
	original: "original",
} as const;

export function tmdbPosterUrl(
	path: string | null,
	size: keyof typeof TMDB_POSTER_SIZES = "md",
): string | null {
	if (!path) return null;
	return `${TMDB_IMAGE_BASE}/${TMDB_POSTER_SIZES[size]}${path}`;
}

export function tmdbBackdropUrl(
	path: string | null,
	size: keyof typeof TMDB_BACKDROP_SIZES = "lg",
): string | null {
	if (!path) return null;
	return `${TMDB_IMAGE_BASE}/${TMDB_BACKDROP_SIZES[size]}${path}`;
}

export function tmdbProfileUrl(
	path: string | null,
	size: keyof typeof TMDB_PROFILE_SIZES = "md",
): string | null {
	if (!path) return null;
	return `${TMDB_IMAGE_BASE}/${TMDB_PROFILE_SIZES[size]}${path}`;
}

export const STREAMING_SERVICES: Record<string, { name: string; color: string }> = {
	netflix: { name: "Netflix", color: "#E50914" },
	"disney+": { name: "Disney+", color: "#113CCF" },
	hulu: { name: "Hulu", color: "#1CE783" },
	"hbo max": { name: "HBO Max", color: "#B535F6" },
	"amazon prime video": { name: "Prime Video", color: "#00A8E1" },
	"apple tv+": { name: "Apple TV+", color: "#000000" },
	crunchyroll: { name: "Crunchyroll", color: "#F47521" },
	peacock: { name: "Peacock", color: "#000000" },
	paramount: { name: "Paramount+", color: "#0064FF" },
};

export const RATING_SOURCES: Record<string, { label: string; maxValue: number }> = {
	imdb: { label: "IMDb", maxValue: 10 },
	tmdb: { label: "TMDB", maxValue: 10 },
	metacritic: { label: "Metacritic", maxValue: 100 },
	trakt: { label: "Trakt", maxValue: 10 },
	tomatoes: { label: "Rotten Tomatoes", maxValue: 100 },
	letterboxd: { label: "Letterboxd", maxValue: 5 },
	rogerebert: { label: "Roger Ebert", maxValue: 4 },
	myanimelist: { label: "MAL", maxValue: 10 },
};

export const GENRES: Record<number, string> = {
	28: "Action",
	12: "Adventure",
	16: "Animation",
	35: "Comedy",
	80: "Crime",
	99: "Documentary",
	18: "Drama",
	10751: "Family",
	14: "Fantasy",
	36: "History",
	27: "Horror",
	10402: "Music",
	9648: "Mystery",
	10749: "Romance",
	878: "Science Fiction",
	10770: "TV Movie",
	53: "Thriller",
	10752: "War",
	37: "Western",
	10759: "Action & Adventure",
	10762: "Kids",
	10763: "News",
	10764: "Reality",
	10765: "Sci-Fi & Fantasy",
	10766: "Soap",
	10767: "Talk",
	10768: "War & Politics",
};
