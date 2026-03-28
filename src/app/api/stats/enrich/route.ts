import { eq } from "drizzle-orm";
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
	cast: { name: string; id: number }[];
	voteAverage: number;
}

const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export async function POST(request: NextRequest) {
	try {
		const body: { titleIds: string[] } = await request.json();
		const titleIds = (body.titleIds || []).slice(0, 50);
		const now = Date.now();

		const results: EnrichedDiaryEntry[] = await Promise.all(
			titleIds.map(async (titleId) => {
				// Check cache first
				const cached = await db
					.select()
					.from(enrichmentCache)
					.where(eq(enrichmentCache.titleId, titleId))
					.get();

				if (cached && now - cached.cachedAt < CACHE_TTL_MS) {
					return {
						titleId,
						runtime: cached.runtime,
						genres: cached.genres ? (JSON.parse(cached.genres) as string[]) : [],
						cast: cached.cast
							? (JSON.parse(cached.cast) as {
									name: string;
									id: number;
								}[])
							: [],
						voteAverage: cached.voteAverage ?? 0,
					};
				}

				const parsed = parseSlug(titleId);
				if (!parsed) {
					return {
						titleId,
						runtime: null,
						genres: [],
						cast: [],
						voteAverage: 0,
					};
				}

				try {
					let result: EnrichedDiaryEntry;

					if (parsed.type === "movie") {
						const [details, credits] = await Promise.all([
							getMovieDetails(parsed.tmdbId),
							getMovieCredits(parsed.tmdbId),
						]);
						result = {
							titleId,
							runtime: details.runtime,
							genres: details.genres.map((g) => g.name),
							cast: credits.cast.slice(0, 5).map((c) => ({ name: c.name, id: c.id })),
							voteAverage: details.vote_average,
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
							cast: credits.cast.slice(0, 5).map((c) => ({ name: c.name, id: c.id })),
							voteAverage: details.vote_average,
						};
					}

					// Write to cache
					await db
						.insert(enrichmentCache)
						.values({
							titleId,
							runtime: result.runtime,
							genres: JSON.stringify(result.genres),
							cast: JSON.stringify(result.cast),
							voteAverage: Math.round(result.voteAverage * 10),
							cachedAt: now,
						})
						.onConflictDoUpdate({
							target: enrichmentCache.titleId,
							set: {
								runtime: result.runtime,
								genres: JSON.stringify(result.genres),
								cast: JSON.stringify(result.cast),
								voteAverage: Math.round(result.voteAverage * 10),
								cachedAt: now,
							},
						});

					return result;
				} catch {
					return {
						titleId,
						runtime: null,
						genres: [],
						cast: [],
						voteAverage: 0,
					};
				}
			}),
		);

		return NextResponse.json({ entries: results });
	} catch {
		return NextResponse.json({ entries: [] }, { status: 500 });
	}
}
