import { and, eq, gt } from "drizzle-orm";
import { NextResponse } from "next/server";

import { getSeasonalAnime } from "@/lib/anilist";
import { db } from "@/lib/db/client";
import { animeSeasonalCache } from "@/lib/db/schema";
import { getMediaByMalId } from "@/lib/mdblist";
import type { AnimeSeason } from "@/types/anilist";

const VALID_SEASONS = new Set<string>(["WINTER", "SPRING", "SUMMER", "FALL"]);
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAL_RESOLVE_CONCURRENCY = 5;

/**
 * GET /api/anime/seasonal?season=SPRING&year=2026
 *
 * Returns seasonal anime from AniList, cached in Turso for 24 hours.
 * Resolves MAL IDs → TMDB IDs via MDBList for CineVault detail page links.
 */
export async function GET(request: Request) {
	const { searchParams } = new URL(request.url);
	const season = (searchParams.get("season") ?? "").toUpperCase();
	const yearParam = searchParams.get("year");

	if (!VALID_SEASONS.has(season)) {
		return NextResponse.json({ error: "Invalid season" }, { status: 400 });
	}

	const year = yearParam ? Number.parseInt(yearParam, 10) : new Date().getFullYear();
	if (Number.isNaN(year) || year < 1990 || year > 2100) {
		return NextResponse.json({ error: "Invalid year" }, { status: 400 });
	}

	try {
		// Check cache
		const cutoff = Date.now() - CACHE_TTL_MS;
		const cached = await db
			.select()
			.from(animeSeasonalCache)
			.where(
				and(
					eq(animeSeasonalCache.season, season),
					eq(animeSeasonalCache.seasonYear, year),
					gt(animeSeasonalCache.cachedAt, cutoff),
				),
			);

		if (cached.length > 0) {
			const entries = cached.map((row) => ({
				anilistId: row.anilistId,
				malId: row.malId,
				tmdbId: row.tmdbId ?? null,
				titleRomaji: row.titleRomaji,
				titleEnglish: row.titleEnglish,
				coverImage: row.coverImage,
				format: row.format,
				genres: row.genres ? (JSON.parse(row.genres) as string[]) : [],
				averageScore: row.averageScore,
				status: row.status,
				nextEpisode: row.nextEpisode,
				nextAiringAt: row.nextAiringAt,
				airingDay: row.airingDay,
			}));
			return NextResponse.json({ entries });
		}

		// Fetch fresh from AniList
		const fresh = await getSeasonalAnime(season as AnimeSeason, year);

		// Resolve MAL IDs → TMDB IDs via MDBList (bounded concurrency)
		const tmdbMap = new Map<number, number>();
		const malEntries = fresh.filter((e) => e.malId);
		let idx = 0;
		async function resolveWorker() {
			while (idx < malEntries.length) {
				const entry = malEntries[idx++];
				try {
					const mdb = await getMediaByMalId(entry.malId!);
					if (mdb?.ids.tmdb) tmdbMap.set(entry.malId!, mdb.ids.tmdb);
				} catch {
					// non-fatal
				}
			}
		}
		await Promise.all(
			Array.from({ length: Math.min(MAL_RESOLVE_CONCURRENCY, malEntries.length) }, () =>
				resolveWorker(),
			),
		);

		// Attach tmdbId to entries
		const enriched = fresh.map((entry) => ({
			...entry,
			tmdbId: entry.malId ? (tmdbMap.get(entry.malId) ?? null) : null,
		}));

		// Delete stale + insert fresh
		await db
			.delete(animeSeasonalCache)
			.where(and(eq(animeSeasonalCache.season, season), eq(animeSeasonalCache.seasonYear, year)));

		if (enriched.length > 0) {
			const now = Date.now();
			await db.insert(animeSeasonalCache).values(
				enriched.map((entry) => ({
					anilistId: entry.anilistId,
					malId: entry.malId,
					tmdbId: entry.tmdbId,
					titleRomaji: entry.titleRomaji,
					titleEnglish: entry.titleEnglish,
					coverImage: entry.coverImage,
					format: entry.format,
					genres: JSON.stringify(entry.genres),
					averageScore: entry.averageScore,
					status: entry.status,
					season,
					seasonYear: year,
					nextEpisode: entry.nextEpisode,
					nextAiringAt: entry.nextAiringAt,
					airingDay: entry.airingDay,
					cachedAt: now,
				})),
			);
		}

		return NextResponse.json({ entries: enriched });
	} catch (err) {
		console.error("[anime/seasonal] error:", err);
		return NextResponse.json({ error: "Failed to fetch seasonal anime" }, { status: 500 });
	}
}
