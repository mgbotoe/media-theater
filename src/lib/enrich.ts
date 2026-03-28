import { cache } from "react";
import { GENRES } from "@/lib/constants";
import { getMediaByTmdbId } from "@/lib/mdblist";
import {
	getMovieCredits,
	getMovieDetails,
	getTvCredits,
	getTvDetails,
	searchMulti,
} from "@/lib/tmdb";
import { extractYear, slugify } from "@/lib/utils";
import type { CastMember, MediaCard, MediaTitle } from "@/types/media";
import type { TmdbMovieListItem, TmdbMultiSearchResult, TmdbTvListItem } from "@/types/tmdb";

function normalizeScore(voteAverage: number): number | null {
	return voteAverage > 0 ? Math.round(voteAverage * 10) : null;
}

/** Convert TMDB movie list item to a MediaCard (no MDBList enrichment) */
export function movieToCard(movie: TmdbMovieListItem): MediaCard {
	return {
		id: slugify("movie", movie.id),
		title: movie.title,
		posterPath: movie.poster_path,
		year: extractYear(movie.release_date),
		mediaType: "movie",
		score: normalizeScore(movie.vote_average),
		genres: movie.genre_ids.map((id) => GENRES[id]).filter(Boolean),
		overview: movie.overview,
	};
}

/** Convert TMDB TV list item to a MediaCard */
export function tvToCard(show: TmdbTvListItem): MediaCard {
	return {
		id: slugify("tv", show.id),
		title: show.name,
		posterPath: show.poster_path,
		year: extractYear(show.first_air_date),
		mediaType: "tv",
		score: normalizeScore(show.vote_average),
		genres: show.genre_ids.map((id) => GENRES[id]).filter(Boolean),
		overview: show.overview,
	};
}

/** Convert TMDB multi-search result to a MediaCard */
export function multiSearchToCard(result: TmdbMultiSearchResult): MediaCard | null {
	if (result.media_type === "person") return null;

	if (result.media_type === "movie") {
		return {
			id: slugify("movie", result.id),
			title: result.title || result.original_title || "Unknown",
			posterPath: result.poster_path,
			year: extractYear(result.release_date),
			mediaType: "movie",
			score: result.vote_average ? normalizeScore(result.vote_average) : null,
			genres: (result.genre_ids || []).map((id) => GENRES[id]).filter(Boolean),
			overview: result.overview,
		};
	}

	return {
		id: slugify("tv", result.id),
		title: result.name || result.original_name || "Unknown",
		posterPath: result.poster_path,
		year: extractYear(result.first_air_date),
		mediaType: "tv",
		score: result.vote_average ? normalizeScore(result.vote_average) : null,
		genres: (result.genre_ids || []).map((id) => GENRES[id]).filter(Boolean),
		overview: result.overview,
	};
}

/** Fully enrich a title — cached per request to deduplicate generateMetadata + page calls */
export const enrichTitle = cache(async function enrichTitle(
	type: "movie" | "tv",
	tmdbId: number,
): Promise<MediaTitle | null> {
	try {
		if (type === "movie") {
			const [movie, credits, mdblistData] = await Promise.all([
				getMovieDetails(tmdbId),
				getMovieCredits(tmdbId),
				getMediaByTmdbId(type, tmdbId),
			]);

			const cast: CastMember[] = credits.cast.slice(0, 20).map((c) => ({
				name: c.name,
				character: c.character,
				profilePath: c.profile_path,
				order: c.order,
			}));
			const year = extractYear(movie.release_date);

			return {
				id: slugify("movie", movie.id),
				title: movie.title,
				originalTitle: movie.original_title,
				overview: movie.overview,
				tagline: movie.tagline || null,
				mediaType: "movie",
				releaseDate: movie.release_date || null,
				year,
				runtime: movie.runtime,
				posterPath: movie.poster_path,
				backdropPath: movie.backdrop_path,
				genres: movie.genres.map((g) => g.name),
				ids: {
					tmdb: movie.id,
					imdb: movie.imdb_id || mdblistData?.ids.imdb || null,
					trakt: mdblistData?.ids.trakt || null,
					tvdb: null,
					mal: mdblistData?.ids.mal || null,
				},
				ratings: mdblistData?.ratings || [],
				score: mdblistData?.score ?? null,
				scoreAverage: mdblistData?.score_average ?? null,
				cast,
				streams: mdblistData?.streams || [],
				certification: mdblistData?.certification || null,
				status: movie.status,
				language: movie.original_language,
			};
		}

		const [show, tvCredits, tvMdblistData] = await Promise.all([
			getTvDetails(tmdbId),
			getTvCredits(tmdbId),
			getMediaByTmdbId(type, tmdbId),
		]);

		const tvCast: CastMember[] = tvCredits.cast.slice(0, 20).map((c) => ({
			name: c.name,
			character: c.character,
			profilePath: c.profile_path,
			order: c.order,
		}));

		const year = extractYear(show.first_air_date);

		return {
			id: slugify("tv", show.id),
			title: show.name,
			originalTitle: show.original_name,
			overview: show.overview,
			tagline: show.tagline || null,
			mediaType: "tv",
			releaseDate: show.first_air_date || null,
			year,
			runtime: show.episode_run_time[0] || null,
			posterPath: show.poster_path,
			backdropPath: show.backdrop_path,
			genres: show.genres.map((g) => g.name),
			ids: {
				tmdb: show.id,
				imdb: tvMdblistData?.ids.imdb || null,
				trakt: tvMdblistData?.ids.trakt || null,
				tvdb: tvMdblistData?.ids.tvdb || null,
				mal: tvMdblistData?.ids.mal || null,
			},
			ratings: tvMdblistData?.ratings || [],
			score: tvMdblistData?.score ?? null,
			scoreAverage: tvMdblistData?.score_average ?? null,
			cast: tvCast,
			streams: tvMdblistData?.streams || [],
			certification: tvMdblistData?.certification || null,
			status: show.status,
			language: show.original_language,
		};
	} catch (error) {
		console.error(`Failed to enrich ${type}-${tmdbId}:`, error);
		return null;
	}
});

/** Look up an AI-recommended title on TMDB for poster/ID */
export async function lookupAiTitle(
	title: string,
	year: number,
	type: "movie" | "tv",
): Promise<{ id: string; posterPath: string | null; score: number | null }> {
	const fallbackId = `${type}-${title.toLowerCase().replace(/\s+/g, "-")}-${year}`;
	try {
		const searchResults = await searchMulti(title);
		const match =
			searchResults.results.find(
				(r) => r.media_type === type && (r.title === title || r.name === title),
			) || searchResults.results.find((r) => r.media_type === type);
		const card = match ? multiSearchToCard(match) : null;
		return {
			id: card?.id || fallbackId,
			posterPath: card?.posterPath ?? null,
			score: card?.score ?? null,
		};
	} catch {
		return { id: fallbackId, posterPath: null, score: null };
	}
}
