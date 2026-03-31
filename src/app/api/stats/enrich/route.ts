import { inArray, sql } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { enrichmentCache } from "@/lib/db/schema";
import { getMovieCredits, getMovieDetails, getTvCredits, getTvDetails } from "@/lib/tmdb";
import { parseSlug } from "@/lib/utils";

export interface EnrichedDiaryEntry {
	titleId: string;
	runtime: number | null;
	genres: string[];
	cast: { name: string; id: number; profilePath?: string | null }[];
	directors: { name: string; id: number; profilePath?: string | null }[];
	countries: string[];
	voteAverage: number;
	posterPath: string | null;
	backdropPath: string | null;
	mdblistRatings: {
		imdb?: number | null;
		tmdb?: number | null;
		rt?: number | null;
		metacritic?: number | null;
		letterboxd?: number | null;
	} | null;
}

const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const BATCH_SIZE = 5; // concurrent TMDB calls per batch to avoid rate limits

/** Ensure new columns exist (migration for existing DBs) */
async function ensureColumns() {
	const cols = ["backdrop_path", "poster_path", "directors", "countries"];
	for (const col of cols) {
		try {
			await db.run(sql`ALTER TABLE enrichment_cache ADD COLUMN ${sql.raw(col)} TEXT`);
		} catch {
			// column already exists
		}
	}
}

/** Safely parse JSON from cache, returning fallback on corruption */
function safeJsonParse<T>(raw: string | null, fallback: T): T {
	if (!raw) return fallback;
	try {
		return JSON.parse(raw) as T;
	} catch {
		return fallback;
	}
}

/** Extract ratings from cached MDBList JSON */
function parseMdblistRatings(raw: string | null): EnrichedDiaryEntry["mdblistRatings"] {
	if (!raw) return null;
	try {
		const data = JSON.parse(raw) as {
			ratings?: { source: string; value: number; score: number }[];
		};
		if (!data.ratings?.length) return null;
		const lookup = new Map(data.ratings.map((r) => [r.source, r]));
		return {
			imdb: lookup.get("imdb")?.value ?? null,
			tmdb: lookup.get("tmdb")?.value ?? null,
			rt: lookup.get("tomatoes")?.value ?? null,
			metacritic: lookup.get("metacritic")?.value ?? null,
			letterboxd: lookup.get("letterboxd")?.value ?? null,
		};
	} catch {
		return null;
	}
}

/** Empty result for unparseable or failed titles */
function emptyResult(titleId: string): EnrichedDiaryEntry {
	return {
		titleId,
		runtime: null,
		genres: [],
		cast: [],
		directors: [],
		countries: [],
		voteAverage: 0,
		posterPath: null,
		backdropPath: null,
		mdblistRatings: null,
	};
}

export async function POST(request: NextRequest) {
	try {
		// Idempotent migration — safe to run on every cold start (no-ops if columns exist)
		await ensureColumns();

		const body: { titleIds: string[] } = await request.json();
		// Accept up to 200 per request (client sends in batches)
		const titleIds = (body.titleIds || []).slice(0, 200);
		const now = Date.now();

		const results: EnrichedDiaryEntry[] = [];
		const toFetch: string[] = [];

		// Phase 1: Batch cache check — single query instead of N individual SELECTs
		const cachedRows = await db
			.select()
			.from(enrichmentCache)
			.where(inArray(enrichmentCache.titleId, titleIds));

		const cachedMap = new Map(cachedRows.map((r) => [r.titleId, r]));

		for (const titleId of titleIds) {
			const cached = cachedMap.get(titleId);
			if (cached && now - cached.cachedAt < CACHE_TTL_MS && cached.genres) {
				const castData = safeJsonParse<{ name: string; id: number; profilePath?: string | null }[]>(
					cached.cast,
					[],
				);
				const genres = safeJsonParse<string[]>(cached.genres, []);
				// If genres parsed as empty despite cached.genres being truthy, cache is corrupt
				if (genres.length === 0) {
					toFetch.push(titleId);
					continue;
				}
				// Treat as stale if missing profilePath or posterPath
				const hasProfiles =
					castData.length === 0 || castData.some((c) => c.profilePath !== undefined);
				const hasPoster = cached.posterPath !== undefined && cached.posterPath !== null;
				if (hasProfiles && hasPoster) {
					results.push({
						titleId,
						runtime: cached.runtime,
						genres,
						cast: castData,
						directors: safeJsonParse<EnrichedDiaryEntry["directors"]>(cached.directors, []),
						countries: safeJsonParse<string[]>(cached.countries, []),
						voteAverage: (cached.voteAverage ?? 0) / 10,
						posterPath: cached.posterPath ?? null,
						backdropPath: cached.backdropPath ?? null,
						mdblistRatings: parseMdblistRatings(cached.mdblistData ?? null),
					});
				} else {
					toFetch.push(titleId);
				}
			} else {
				toFetch.push(titleId);
			}
		}

		// Phase 2: Fetch uncached titles from TMDB in small batches
		for (let i = 0; i < toFetch.length; i += BATCH_SIZE) {
			const batch = toFetch.slice(i, i + BATCH_SIZE);
			const batchResults = await Promise.all(
				batch.map(async (titleId) => {
					const parsed = parseSlug(titleId);
					if (!parsed) return emptyResult(titleId);

					try {
						let result: EnrichedDiaryEntry;
						let imdbId: string | null = null;

						if (parsed.type === "movie") {
							const [details, credits] = await Promise.all([
								getMovieDetails(parsed.tmdbId),
								getMovieCredits(parsed.tmdbId),
							]);
							imdbId = details.imdb_id || null;
							const directors = credits.crew
								.filter((c) => c.job === "Director")
								.slice(0, 3)
								.map((c) => ({ name: c.name, id: c.id, profilePath: c.profile_path }));
							const countries = (details.production_countries || []).map((c) => c.iso_3166_1);
							result = {
								titleId,
								runtime: details.runtime,
								genres: details.genres.map((g) => g.name),
								cast: credits.cast
									.slice(0, 5)
									.map((c) => ({ name: c.name, id: c.id, profilePath: c.profile_path })),
								directors,
								countries,
								voteAverage: details.vote_average,
								posterPath: details.poster_path ?? null,
								backdropPath: details.backdrop_path ?? null,
								mdblistRatings: null,
							};
						} else {
							const [details, credits] = await Promise.all([
								getTvDetails(parsed.tmdbId),
								getTvCredits(parsed.tmdbId),
							]);
							// TV: use created_by as directors, fall back to crew directors
							let directors = (details.created_by || [])
								.slice(0, 3)
								.map((c) => ({ name: c.name, id: c.id, profilePath: c.profile_path }));
							if (directors.length === 0) {
								directors = credits.crew
									.filter((c) => c.job === "Director")
									.slice(0, 3)
									.map((c) => ({ name: c.name, id: c.id, profilePath: c.profile_path }));
							}
							const countries = details.origin_country || [];
							result = {
								titleId,
								runtime: details.episode_run_time[0] || null,
								genres: details.genres.map((g) => g.name),
								cast: credits.cast
									.slice(0, 5)
									.map((c) => ({ name: c.name, id: c.id, profilePath: c.profile_path })),
								directors,
								countries,
								voteAverage: details.vote_average,
								posterPath: details.poster_path ?? null,
								backdropPath: details.backdrop_path ?? null,
								mdblistRatings: null,
							};
						}

						// Read MDBList ratings from existing cache (if available)
						const existingCache = cachedMap.get(titleId);
						if (existingCache?.mdblistData) {
							result.mdblistRatings = parseMdblistRatings(existingCache.mdblistData);
						}

						// Cache the result
						const cacheValues = {
							runtime: result.runtime,
							genres: JSON.stringify(result.genres),
							cast: JSON.stringify(result.cast),
							directors: JSON.stringify(result.directors),
							countries: JSON.stringify(result.countries),
							voteAverage: Math.round(result.voteAverage * 10),
							posterPath: result.posterPath,
							backdropPath: result.backdropPath,
							cachedAt: now,
							...(imdbId ? { imdbId } : {}),
						};
						await db
							.insert(enrichmentCache)
							.values({ titleId, ...cacheValues })
							.onConflictDoUpdate({
								target: enrichmentCache.titleId,
								set: cacheValues,
							});

						return result;
					} catch {
						return emptyResult(titleId);
					}
				}),
			);
			results.push(...batchResults);
		}

		return NextResponse.json({ entries: results });
	} catch {
		return NextResponse.json({ entries: [] }, { status: 500 });
	}
}
