import { eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { tmdbTraktMap } from "@/lib/db/schema";
import { traktHeaders } from "@/lib/trakt";
import type { TraktWatchedProgress } from "@/types/trakt";

const TRAKT_BASE = "https://api.trakt.tv";

// Module-level hot cache: tmdbId → traktId
const idCache = new Map<number, number>();
// In-flight dedup: prevent concurrent workers from duplicating API calls
const inFlight = new Map<number, Promise<number | null>>();

export async function searchTraktShow(tmdbId: number, accessToken: string): Promise<number | null> {
	const res = await fetch(`${TRAKT_BASE}/search/tmdb/${tmdbId}?type=show`, {
		headers: traktHeaders(accessToken),
	});
	if (!res.ok) return null;

	const results = (await res.json()) as {
		type: string;
		show?: { ids: { trakt: number } };
	}[];
	const match = results.find((r) => r.type === "show");
	return match?.show?.ids.trakt ?? null;
}

export async function getTraktShowProgress(
	traktId: number | string,
	accessToken: string,
): Promise<TraktWatchedProgress | null> {
	try {
		const res = await fetch(
			`${TRAKT_BASE}/shows/${traktId}/progress/watched?hidden=false&specials=false&count_specials=false`,
			{ headers: traktHeaders(accessToken) },
		);
		if (!res.ok) {
			if (res.status === 429) throw new Error("RATE_LIMITED");
			return null;
		}
		return (await res.json()) as TraktWatchedProgress;
	} catch (err) {
		if (err instanceof Error && err.message === "RATE_LIMITED") throw err;
		return null;
	}
}

/** Resolve TMDB show ID → Trakt ID. Checks: module cache → Turso → Trakt search API. */
export async function resolveTraktId(tmdbId: number, accessToken: string): Promise<number | null> {
	// 1. Module-level cache (positive hits only)
	if (idCache.has(tmdbId)) return idCache.get(tmdbId)!;

	// 2. Dedup concurrent requests for the same ID
	if (inFlight.has(tmdbId)) return inFlight.get(tmdbId)!;

	const promise = resolveUncached(tmdbId, accessToken).finally(() => inFlight.delete(tmdbId));
	inFlight.set(tmdbId, promise);
	return promise;
}

async function resolveUncached(tmdbId: number, accessToken: string): Promise<number | null> {
	// 1. Turso lookup
	const row = await db
		.select({ traktId: tmdbTraktMap.traktId })
		.from(tmdbTraktMap)
		.where(eq(tmdbTraktMap.tmdbId, tmdbId))
		.get();

	if (row) {
		idCache.set(tmdbId, row.traktId);
		return row.traktId;
	}

	// 2. Trakt search API fallback
	const traktId = await searchTraktShow(tmdbId, accessToken);

	// Cache positive results only — null misses are retried on next request
	if (traktId !== null) {
		const now = Date.now();
		idCache.set(tmdbId, traktId);
		await db
			.insert(tmdbTraktMap)
			.values({ tmdbId, traktId, updatedAt: now })
			.onConflictDoUpdate({
				target: tmdbTraktMap.tmdbId,
				set: { traktId, updatedAt: now },
			});
	}

	return traktId;
}

/** Batch-load ID mappings from Turso into module cache. */
export async function preloadTraktIds(tmdbIds: number[]): Promise<void> {
	const uncached = tmdbIds.filter((id) => !idCache.has(id));
	if (uncached.length === 0) return;

	const rows = await db
		.select({ tmdbId: tmdbTraktMap.tmdbId, traktId: tmdbTraktMap.traktId })
		.from(tmdbTraktMap)
		.where(inArray(tmdbTraktMap.tmdbId, uncached))
		.all();

	for (const row of rows) {
		idCache.set(row.tmdbId, row.traktId);
	}
}

/** Batch-upsert ID mappings into Turso + module cache (single DB round-trip). */
export async function saveTraktIdMappings(
	mappings: { tmdbId: number; traktId: number }[],
): Promise<void> {
	const now = Date.now();
	for (const { tmdbId, traktId } of mappings) {
		idCache.set(tmdbId, traktId);
	}
	await db
		.insert(tmdbTraktMap)
		.values(mappings.map(({ tmdbId, traktId }) => ({ tmdbId, traktId, updatedAt: now })))
		.onConflictDoUpdate({
			target: tmdbTraktMap.tmdbId,
			set: { traktId: sql`excluded.trakt_id`, updatedAt: now },
		});
}
