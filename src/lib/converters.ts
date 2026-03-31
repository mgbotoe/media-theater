import { GENRES } from "@/lib/constants";
import { extractYear, slugify } from "@/lib/utils";
import type { MediaCard, PersonCredit } from "@/types/media";
import type {
	TmdbCombinedCreditCrew,
	TmdbMovieListItem,
	TmdbMultiSearchResult,
	TmdbTvListItem,
} from "@/types/tmdb";

function normalizeScore(voteAverage: number): number | null {
	return voteAverage > 0 ? Math.round(voteAverage * 10) : null;
}

/** Detect anime: Japanese language + Animation genre (16) */
function detectAnime(originalLanguage: string | undefined | null, genreIds: number[]): boolean {
	return originalLanguage === "ja" && genreIds.includes(16);
}

/** Convert TMDB movie list item to a MediaCard (no MDBList enrichment) */
export function movieToCard(movie: TmdbMovieListItem): MediaCard {
	return {
		id: slugify("movie", movie.id),
		title: movie.title,
		posterPath: movie.poster_path,
		backdropPath: movie.backdrop_path,
		year: extractYear(movie.release_date),
		mediaType: "movie",
		score: normalizeScore(movie.vote_average),
		genres: movie.genre_ids.map((id) => GENRES[id]).filter(Boolean),
		overview: movie.overview,
		releaseDate: movie.release_date || null,
		isAnime: detectAnime(movie.original_language, movie.genre_ids),
	};
}

/** Convert TMDB TV list item to a MediaCard */
export function tvToCard(show: TmdbTvListItem): MediaCard {
	return {
		id: slugify("tv", show.id),
		title: show.name,
		posterPath: show.poster_path,
		backdropPath: show.backdrop_path,
		year: extractYear(show.first_air_date),
		mediaType: "tv",
		score: normalizeScore(show.vote_average),
		genres: show.genre_ids.map((id) => GENRES[id]).filter(Boolean),
		overview: show.overview,
		releaseDate: show.first_air_date || null,
		isAnime: detectAnime(show.original_language, show.genre_ids),
	};
}

/** Convert TMDB multi-search result to a MediaCard */
export function multiSearchToCard(result: TmdbMultiSearchResult): MediaCard | null {
	if (result.media_type === "person") return null;

	const genreIds = result.genre_ids || [];

	if (result.media_type === "movie") {
		return {
			id: slugify("movie", result.id),
			title: result.title || result.original_title || "Unknown",
			posterPath: result.poster_path,
			year: extractYear(result.release_date),
			mediaType: "movie",
			score: result.vote_average ? normalizeScore(result.vote_average) : null,
			genres: genreIds.map((id) => GENRES[id]).filter(Boolean),
			overview: result.overview,
			isAnime: detectAnime(result.original_language, genreIds),
		};
	}

	return {
		id: slugify("tv", result.id),
		title: result.name || result.original_name || "Unknown",
		posterPath: result.poster_path,
		year: extractYear(result.first_air_date),
		mediaType: "tv",
		score: result.vote_average ? normalizeScore(result.vote_average) : null,
		genres: genreIds.map((id) => GENRES[id]).filter(Boolean),
		overview: result.overview,
		isAnime: detectAnime(result.original_language, genreIds),
	};
}

/** Convert a TMDB person combined credit (cast) to a PersonCredit */
export function personCreditToCard(
	credit: import("@/types/tmdb").TmdbCombinedCreditCast,
): PersonCredit {
	const isMovie = credit.media_type === "movie";
	return {
		id: slugify(isMovie ? "movie" : "tv", credit.id),
		title: isMovie ? (credit.title ?? "Unknown") : (credit.name ?? "Unknown"),
		posterPath: credit.poster_path,
		year: extractYear(isMovie ? credit.release_date : credit.first_air_date),
		mediaType: isMovie ? "movie" : "tv",
		score: normalizeScore(credit.vote_average ?? 0),
		genres: (credit.genre_ids || []).map((id) => GENRES[id]).filter(Boolean),
		overview: credit.overview,
		role: credit.character || null,
		creditType: "cast",
	};
}

/** Convert a TMDB person combined crew credit to a PersonCredit */
export function personCrewToCard(credit: TmdbCombinedCreditCrew): PersonCredit {
	const isMovie = credit.media_type === "movie";
	return {
		id: slugify(isMovie ? "movie" : "tv", credit.id),
		title: isMovie ? (credit.title ?? "Unknown") : (credit.name ?? "Unknown"),
		posterPath: credit.poster_path,
		year: extractYear(isMovie ? credit.release_date : credit.first_air_date),
		mediaType: isMovie ? "movie" : "tv",
		score: normalizeScore(credit.vote_average ?? 0),
		genres: (credit.genre_ids || []).map((id) => GENRES[id]).filter(Boolean),
		overview: credit.overview,
		role: credit.job || null,
		creditType: "crew",
	};
}
