import { cache } from "react";
import { cacheMdblist, getCachedMdblist } from "@/lib/enrich-cache";
import { getMediaByTmdbId } from "@/lib/mdblist";
import {
	getMovieCredits,
	getMovieDetails,
	getTitleVideos,
	getTvCredits,
	getTvDetails,
	searchMulti,
} from "@/lib/tmdb";
import { extractYear, slugify } from "@/lib/utils";
import type { CastMember, MediaTitle } from "@/types/media";

/** Pick the best YouTube trailer URL from TMDB videos */
function pickTrailerUrl(videos: import("@/types/tmdb").TmdbVideo[]): string | null {
	const youtube = videos.filter((v) => v.site === "YouTube");
	// Prefer official trailers, then teasers, then any video
	const trailer =
		youtube.find((v) => v.type === "Trailer" && v.official) ??
		youtube.find((v) => v.type === "Trailer") ??
		youtube.find((v) => v.type === "Teaser" && v.official) ??
		youtube.find((v) => v.type === "Teaser") ??
		youtube[0];
	return trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null;
}

/** Extract US certification from TMDB release_dates (movies) */
function extractMovieCertification(releaseDates?: {
	results: { iso_3166_1: string; release_dates: { certification: string }[] }[];
}): string | null {
	const us = releaseDates?.results.find((r) => r.iso_3166_1 === "US");
	const cert = us?.release_dates.find((rd) => rd.certification)?.certification;
	return cert || null;
}

/** Extract US content rating from TMDB content_ratings (TV) */
function extractTvCertification(contentRatings?: {
	results: { iso_3166_1: string; rating: string }[];
}): string | null {
	return contentRatings?.results.find((r) => r.iso_3166_1 === "US")?.rating || null;
}

// Re-export converters for backward compatibility
export { movieToCard, multiSearchToCard, personCreditToCard, tvToCard } from "@/lib/converters";

/** Fully enrich a title — cached per request to deduplicate generateMetadata + page calls */
export const enrichTitle = cache(async function enrichTitle(
	type: "movie" | "tv",
	tmdbId: number,
): Promise<MediaTitle | null> {
	try {
		const titleId = slugify(type, tmdbId);
		const cachedMdb = await getCachedMdblist(titleId);

		if (type === "movie") {
			const [movie, credits, mdblistData, videos] = await Promise.all([
				getMovieDetails(tmdbId),
				getMovieCredits(tmdbId),
				cachedMdb ? Promise.resolve(null) : getMediaByTmdbId(type, tmdbId),
				getTitleVideos(type, tmdbId).catch(() => null),
			]);
			const mdb = cachedMdb ?? mdblistData;
			if (!cachedMdb) {
				// Cache result (or empty marker to prevent repeated failed lookups — 2h TTL)
				void cacheMdblist(
					titleId,
					mdblistData ??
						({
							ratings: [],
							ids: {},
							streams: [],
						} as unknown as import("@/types/mdblist").MdblistMediaInfo),
				);
			}

			const cast: CastMember[] = credits.cast.slice(0, 20).map((c) => ({
				name: c.name,
				character: c.character,
				profilePath: c.profile_path,
				personId: c.id,
				order: c.order,
			}));
			const directors = credits.crew
				.filter((c) => c.job === "Director")
				.map((c) => ({ name: c.name, id: c.id }));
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
					imdb: movie.imdb_id || mdb?.ids.imdb || null,
					trakt: mdb?.ids.trakt || null,
					tvdb: null,
					mal: mdb?.ids.mal || null,
				},
				ratings: mdb?.ratings || [],
				score: mdb?.score ?? null,
				scoreAverage: mdb?.score_average ?? null,
				cast,
				streams: mdb?.streams || [],
				certification: extractMovieCertification(movie.release_dates) || mdb?.certification || null,
				status: movie.status,
				language: movie.original_language,
				trailer: pickTrailerUrl(videos?.results ?? []) ?? mdb?.trailer ?? null,
				directors,
				budget: movie.budget || null,
				revenue: movie.revenue || null,
				collection: movie.belongs_to_collection
					? { id: movie.belongs_to_collection.id, name: movie.belongs_to_collection.name }
					: null,
			};
		}

		const [show, tvCredits, tvMdblistData, tvVideos] = await Promise.all([
			getTvDetails(tmdbId),
			getTvCredits(tmdbId),
			cachedMdb ? Promise.resolve(null) : getMediaByTmdbId(type, tmdbId),
			getTitleVideos(type, tmdbId).catch(() => null),
		]);
		const tvMdb = cachedMdb ?? tvMdblistData;
		if (!cachedMdb) {
			void cacheMdblist(
				titleId,
				tvMdblistData ??
					({
						ratings: [],
						ids: {},
						streams: [],
					} as unknown as import("@/types/mdblist").MdblistMediaInfo),
			);
		}

		const tvCast: CastMember[] = tvCredits.cast.slice(0, 20).map((c) => ({
			name: c.name,
			character: c.character,
			profilePath: c.profile_path,
			personId: c.id,
			order: c.order,
		}));

		const year = extractYear(show.first_air_date);

		const creators = (show.created_by || []).map((c) => ({ name: c.name, id: c.id }));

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
				imdb: tvMdb?.ids.imdb || null,
				trakt: tvMdb?.ids.trakt || null,
				tvdb: tvMdb?.ids.tvdb || null,
				mal: tvMdb?.ids.mal || null,
			},
			ratings: tvMdb?.ratings || [],
			score: tvMdb?.score ?? null,
			scoreAverage: tvMdb?.score_average ?? null,
			cast: tvCast,
			streams: tvMdb?.streams || [],
			certification: extractTvCertification(show.content_ratings) || tvMdb?.certification || null,
			status: show.status,
			language: show.original_language,
			trailer: pickTrailerUrl(tvVideos?.results ?? []) ?? tvMdb?.trailer ?? null,
			directors: creators,
			budget: null,
			revenue: null,
			collection: null,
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
): Promise<{
	id: string;
	posterPath: string | null;
	backdropPath: string | null;
	score: number | null;
	genres: string[];
}> {
	const { multiSearchToCard } = await import("@/lib/converters");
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
			backdropPath: card?.backdropPath ?? null,
			score: card?.score ?? null,
			genres: card?.genres ?? [],
		};
	} catch {
		return { id: fallbackId, posterPath: null, backdropPath: null, score: null, genres: [] };
	}
}
