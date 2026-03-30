import { eq, inArray } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
	CACHE_TMDB_DEFAULT,
	RD_AVAILABLE_TTL_MS,
	RD_UNAVAILABLE_TTL_MS,
	TORRENTIO_BASE_URL,
} from "@/lib/config";
import { db } from "@/lib/db/client";
import { enrichmentCache } from "@/lib/db/schema";
import { fetchTmdb } from "@/lib/tmdb";

interface TitleCheck {
	titleId: string;
	type: "movie" | "tv";
	tmdbId: number;
}

function getRdApiKey(): string {
	const key = process.env.REAL_DEBRID_API_KEY;
	if (!key) throw new Error("REAL_DEBRID_API_KEY is not set");
	return key;
}

async function getImdbId(
	titleId: string,
	type: "movie" | "tv",
	tmdbId: number,
): Promise<string | null> {
	const cached = await db
		.select({ imdbId: enrichmentCache.imdbId })
		.from(enrichmentCache)
		.where(eq(enrichmentCache.titleId, titleId))
		.get();

	if (cached?.imdbId) return cached.imdbId;

	try {
		const endpoint = type === "movie" ? `/movie/${tmdbId}` : `/tv/${tmdbId}/external_ids`;
		const data = await fetchTmdb<{ imdb_id: string | null }>(endpoint);
		const imdbId = data.imdb_id;
		if (imdbId) {
			await db
				.insert(enrichmentCache)
				.values({ titleId, imdbId, cachedAt: Date.now() })
				.onConflictDoUpdate({
					target: enrichmentCache.titleId,
					set: { imdbId },
				});
		}
		return imdbId;
	} catch {
		return null;
	}
}

/** Quality tiers we refuse to count as "streamable" */
const LOW_QUALITY_PATTERNS = /\b(cam|camrip|hdcam|ts|telesync|tc|telecine|scr|screener|dvdscr)\b/i;

function isAcceptableQuality(stream: { name?: string; title?: string }): boolean {
	const text = `${stream.name ?? ""} ${stream.title ?? ""}`;
	return !LOW_QUALITY_PATTERNS.test(text);
}

async function checkTorrentioRd(type: "movie" | "tv", imdbId: string): Promise<boolean> {
	try {
		const stremioType = type === "movie" ? "movie" : "series";
		const rdKey = getRdApiKey();
		// Note: RD key is in the URL path (Torrentio addon requirement).
		// Using cache: "force-cache" to suppress Next.js fetch logging of the full URL.
		const res = await fetch(
			`${TORRENTIO_BASE_URL}/realdebrid=${rdKey}/stream/${stremioType}/${imdbId}.json`,
			{
				cache: "force-cache",
				next: { revalidate: CACHE_TMDB_DEFAULT },
				signal: AbortSignal.timeout(10000),
			},
		);
		if (!res.ok) return false;
		const data = (await res.json()) as {
			streams?: { name?: string; title?: string }[];
		};
		if (!data.streams || data.streams.length === 0) return false;
		// Only count as available if at least one stream is decent quality
		return data.streams.some(isAcceptableQuality);
	} catch {
		return false;
	}
}

export async function POST(request: NextRequest) {
	try {
		const { titles, force } = (await request.json()) as {
			titles: TitleCheck[];
			force?: boolean;
		};
		console.log(
			`[RD Check] Received ${titles?.length ?? 0} titles to check${force ? " (forced)" : ""}`,
		);
		if (!titles || titles.length === 0) {
			return NextResponse.json({ results: [] });
		}

		const now = Date.now();
		const results: { titleId: string; available: boolean }[] = [];
		const toCheck: {
			titleId: string;
			imdbId: string;
			type: "movie" | "tv";
		}[] = [];

		const batch = titles.slice(0, 50);
		const batchIds = batch.map((t) => t.titleId);

		// Phase 1: Batch-load cache rows for all titles in one query
		const cachedRows = !force
			? await db
					.select({
						titleId: enrichmentCache.titleId,
						imdbId: enrichmentCache.imdbId,
						rdAvailable: enrichmentCache.rdAvailable,
						rdCheckedAt: enrichmentCache.rdCheckedAt,
					})
					.from(enrichmentCache)
					.where(inArray(enrichmentCache.titleId, batchIds))
			: [];
		const cacheMap = new Map(cachedRows.map((r) => [r.titleId, r]));

		const needImdbLookup: TitleCheck[] = [];
		for (const title of batch) {
			const cached = cacheMap.get(title.titleId);
			if (!force && cached?.rdCheckedAt) {
				const ttl = cached.rdAvailable === 1 ? RD_AVAILABLE_TTL_MS : RD_UNAVAILABLE_TTL_MS;
				if (now - cached.rdCheckedAt < ttl) {
					results.push({ titleId: title.titleId, available: cached.rdAvailable === 1 });
					continue;
				}
			}

			// Use cached imdbId if available, otherwise need to look up
			const cachedImdb = cached?.imdbId;
			if (cachedImdb) {
				toCheck.push({ titleId: title.titleId, imdbId: cachedImdb, type: title.type });
			} else {
				needImdbLookup.push(title);
			}
		}

		// Fetch missing IMDb IDs (these are cache misses — still sequential for TMDB rate limiting)
		for (const title of needImdbLookup) {
			const imdbId = await getImdbId(title.titleId, title.type, title.tmdbId);
			if (imdbId) {
				toCheck.push({ titleId: title.titleId, imdbId, type: title.type });
			} else {
				results.push({ titleId: title.titleId, available: false });
			}
		}

		// Phase 2: Check Torrentio with RD config for cache misses
		for (let i = 0; i < toCheck.length; i++) {
			const item = toCheck[i];
			const available = await checkTorrentioRd(item.type, item.imdbId);
			results.push({ titleId: item.titleId, available });

			await db
				.insert(enrichmentCache)
				.values({
					titleId: item.titleId,
					imdbId: item.imdbId,
					rdAvailable: available ? 1 : 0,
					rdCheckedAt: now,
					cachedAt: now,
				})
				.onConflictDoUpdate({
					target: enrichmentCache.titleId,
					set: {
						imdbId: item.imdbId,
						rdAvailable: available ? 1 : 0,
						rdCheckedAt: now,
					},
				});

			// Respect Torrentio — small delay between calls
			if (i < toCheck.length - 1) {
				await new Promise((r) => setTimeout(r, 100));
			}
		}

		const availableCount = results.filter((r) => r.available).length;
		console.log(
			`[RD Check] Done: ${results.length} checked, ${availableCount} available, ${toCheck.length} were fresh checks`,
		);
		return NextResponse.json({ results });
	} catch (error) {
		console.error("RD check error:", error);
		return NextResponse.json({ results: [] }, { status: 500 });
	}
}
