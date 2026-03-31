import { inArray } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { RD_AVAILABLE_TTL_MS, RD_UNAVAILABLE_TTL_MS, TORRENTIO_BASE_URL } from "@/lib/config";
import { db } from "@/lib/db/client";
import { enrichmentCache } from "@/lib/db/schema";
import { fetchTmdb } from "@/lib/tmdb";

interface TitleCheck {
	titleId: string;
	type: "movie" | "tv";
	tmdbId: number;
}

/** Max concurrent Torrentio requests — enough to be fast, low enough to be polite */
const TORRENTIO_CONCURRENCY = 4;
/** Max concurrent TMDB lookups for IMDb IDs */
const TMDB_CONCURRENCY = 5;

function getRdApiKey(): string {
	const key = process.env.REAL_DEBRID_API_KEY;
	if (!key) throw new Error("REAL_DEBRID_API_KEY is not set");
	return key;
}

/** Resolve TMDB ID → IMDb ID, checking Turso cache first */
async function getImdbId(
	titleId: string,
	type: "movie" | "tv",
	tmdbId: number,
	cacheMap: Map<string, { imdbId: string | null }>,
): Promise<string | null> {
	const cached = cacheMap.get(titleId);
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

/** Positive quality signals — at least one must be present to count as streamable */
const GOOD_QUALITY_PATTERNS =
	/\b(720p|1080p|2160p|4k|web[- ]?dl|web[- ]?rip|webrip|blu[- ]?ray|bdrip|brrip|hdrip|remux|dvdrip)\b/i;

function isAcceptableQuality(stream: { name?: string; title?: string }): boolean {
	const text = `${stream.name ?? ""} ${stream.title ?? ""}`;
	if (LOW_QUALITY_PATTERNS.test(text)) return false;
	return GOOD_QUALITY_PATTERNS.test(text);
}

async function checkTorrentioRd(type: "movie" | "tv", imdbId: string): Promise<boolean> {
	try {
		const stremioType = type === "movie" ? "movie" : "series";
		const rdKey = getRdApiKey();
		const res = await fetch(
			`${TORRENTIO_BASE_URL}/realdebrid=${rdKey}/stream/${stremioType}/${imdbId}.json`,
			{
				// no-store: let Turso TTL be the single staleness authority
				// (force-cache was creating a 1h shadow cache that conflicted with Turso's 4h/7d TTL)
				cache: "no-store",
				signal: AbortSignal.timeout(10000),
			},
		);
		if (!res.ok) return false;
		const data = (await res.json()) as {
			streams?: { name?: string; title?: string }[];
		};
		if (!data.streams || data.streams.length === 0) return false;
		return data.streams.some(isAcceptableQuality);
	} catch {
		return false;
	}
}

/** Run async tasks with bounded concurrency */
async function parallelMap<T, R>(
	items: T[],
	fn: (item: T) => Promise<R>,
	concurrency: number,
): Promise<R[]> {
	const results: R[] = new Array(items.length);
	let index = 0;

	async function worker() {
		while (index < items.length) {
			const i = index++;
			results[i] = await fn(items[i]);
		}
	}

	await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
	return results;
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
		const toCheck: { titleId: string; imdbId: string; type: "movie" | "tv" }[] = [];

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

			const cachedImdb = cached?.imdbId;
			if (cachedImdb) {
				toCheck.push({ titleId: title.titleId, imdbId: cachedImdb, type: title.type });
			} else {
				needImdbLookup.push(title);
			}
		}

		// Phase 1b: Resolve missing IMDb IDs in parallel (bounded concurrency)
		if (needImdbLookup.length > 0) {
			const resolved = await parallelMap(
				needImdbLookup,
				async (title) => {
					const imdbId = await getImdbId(title.titleId, title.type, title.tmdbId, cacheMap);
					return { titleId: title.titleId, imdbId, type: title.type };
				},
				TMDB_CONCURRENCY,
			);
			for (const r of resolved) {
				if (r.imdbId) {
					toCheck.push({ titleId: r.titleId, imdbId: r.imdbId, type: r.type });
				} else {
					results.push({ titleId: r.titleId, available: false });
				}
			}
		}

		// Phase 2: Check Torrentio in parallel (bounded concurrency)
		if (toCheck.length > 0) {
			const checked = await parallelMap(
				toCheck,
				async (item) => {
					const available = await checkTorrentioRd(item.type, item.imdbId);
					// Cache result immediately (fire-and-forget — don't block the response)
					db.insert(enrichmentCache)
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
						})
						.then(() => {})
						.catch(() => {});
					return { titleId: item.titleId, available };
				},
				TORRENTIO_CONCURRENCY,
			);
			results.push(...checked);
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
