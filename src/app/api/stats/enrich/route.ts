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
	voteAverage: number;
	posterPath: string | null;
	backdropPath: string | null;
}

const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const BATCH_SIZE = 5; // concurrent TMDB calls per batch to avoid rate limits

/** Ensure new columns exist (migration for existing DBs) */
async function ensureColumns() {
	try {
		await db.run(sql`ALTER TABLE enrichment_cache ADD COLUMN backdrop_path TEXT`);
	} catch {
		// column already exists
	}
	try {
		await db.run(sql`ALTER TABLE enrichment_cache ADD COLUMN poster_path TEXT`);
	} catch {
		// column already exists
	}
}

let columnsChecked = false;

export async function POST(request: NextRequest) {
	try {
		// One-time migration for backdrop column
		if (!columnsChecked) {
			await ensureColumns();
			columnsChecked = true;
		}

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
				const castData = cached.cast
					? (JSON.parse(cached.cast) as { name: string; id: number; profilePath?: string | null }[])
					: [];
				// Treat as stale if missing profilePath or posterPath
				const hasProfiles =
					castData.length === 0 || castData.some((c) => c.profilePath !== undefined);
				const hasPoster = cached.posterPath !== undefined && cached.posterPath !== null;
				if (hasProfiles && hasPoster) {
					results.push({
						titleId,
						runtime: cached.runtime,
						genres: cached.genres ? (JSON.parse(cached.genres) as string[]) : [],
						cast: castData,
						voteAverage: (cached.voteAverage ?? 0) / 10,
						posterPath: cached.posterPath ?? null,
						backdropPath: cached.backdropPath ?? null,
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
					if (!parsed) {
						return {
							titleId,
							runtime: null,
							genres: [] as string[],
							cast: [] as { name: string; id: number }[],
							voteAverage: 0,
							posterPath: null,
							backdropPath: null,
						};
					}

					try {
						let result: EnrichedDiaryEntry;
						let imdbId: string | null = null;

						if (parsed.type === "movie") {
							const [details, credits] = await Promise.all([
								getMovieDetails(parsed.tmdbId),
								getMovieCredits(parsed.tmdbId),
							]);
							imdbId = details.imdb_id || null;
							result = {
								titleId,
								runtime: details.runtime,
								genres: details.genres.map((g) => g.name),
								cast: credits.cast
									.slice(0, 5)
									.map((c) => ({ name: c.name, id: c.id, profilePath: c.profile_path })),
								voteAverage: details.vote_average,
								posterPath: details.poster_path ?? null,
								backdropPath: details.backdrop_path ?? null,
							};
						} else {
							const [details, credits] = await Promise.all([
								getTvDetails(parsed.tmdbId),
								getTvCredits(parsed.tmdbId),
							]);
							result = {
								titleId,
								runtime: details.episode_run_time[0] || null,
								genres: details.genres.map((g) => g.name),
								cast: credits.cast
									.slice(0, 5)
									.map((c) => ({ name: c.name, id: c.id, profilePath: c.profile_path })),
								voteAverage: details.vote_average,
								posterPath: details.poster_path ?? null,
								backdropPath: details.backdrop_path ?? null,
							};
						}

						// Cache the result
						const cacheValues = {
							runtime: result.runtime,
							genres: JSON.stringify(result.genres),
							cast: JSON.stringify(result.cast),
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
						return {
							titleId,
							runtime: null,
							genres: [] as string[],
							cast: [] as { name: string; id: number }[],
							voteAverage: 0,
							posterPath: null,
							backdropPath: null,
						};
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
