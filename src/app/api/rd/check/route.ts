import { eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { enrichmentCache } from "@/lib/db/schema";
import { fetchTmdb } from "@/lib/tmdb";
import { parseSlug } from "@/lib/utils";

const RD_BASE = "https://api.real-debrid.com/rest/1.0";
const RD_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const TORRENTIO_BASE = "https://torrentio.strem.fun";

interface TorrentioStream {
	infoHash?: string;
	name?: string;
	title?: string;
}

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
	// Check cache first
	const cached = await db
		.select({ imdbId: enrichmentCache.imdbId })
		.from(enrichmentCache)
		.where(eq(enrichmentCache.titleId, titleId))
		.get();

	if (cached?.imdbId) return cached.imdbId;

	// Fetch from TMDB
	try {
		if (type === "movie") {
			const details = await fetchTmdb<{ imdb_id: string | null }>(`/movie/${tmdbId}`);
			const imdbId = details.imdb_id;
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
		}

		// TV: use external_ids endpoint
		const externalIds = await fetchTmdb<{ imdb_id: string | null }>(`/tv/${tmdbId}/external_ids`);
		const imdbId = externalIds.imdb_id;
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

async function getTorrentioHashes(type: "movie" | "tv", imdbId: string): Promise<string[]> {
	try {
		const stremioType = type === "movie" ? "movie" : "series";
		const res = await fetch(`${TORRENTIO_BASE}/stream/${stremioType}/${imdbId}.json`, {
			next: { revalidate: 3600 },
		});
		if (!res.ok) return [];
		const data = (await res.json()) as { streams?: TorrentioStream[] };
		if (!data.streams) return [];

		const hashes = data.streams
			.map((s) => s.infoHash)
			.filter((h): h is string => !!h && h.length === 40);

		// Deduplicate and limit
		return [...new Set(hashes)].slice(0, 30);
	} catch {
		return [];
	}
}

async function checkRdAvailability(hashes: string[]): Promise<boolean> {
	if (hashes.length === 0) return false;

	try {
		const hashPath = hashes.slice(0, 50).join("/");
		const res = await fetch(`${RD_BASE}/torrents/instantAvailability/${hashPath}`, {
			headers: {
				Authorization: `Bearer ${getRdApiKey()}`,
			},
		});
		if (!res.ok) return false;

		const data = (await res.json()) as Record<string, { rd?: Record<string, unknown>[] }>;

		// If any hash has RD availability data, it's available
		for (const hash of Object.keys(data)) {
			const entry = data[hash];
			if (entry?.rd && entry.rd.length > 0) return true;
		}
		return false;
	} catch {
		return false;
	}
}

export async function POST(request: NextRequest) {
	try {
		const { titles } = (await request.json()) as { titles: TitleCheck[] };
		if (!titles || titles.length === 0) {
			return NextResponse.json({ results: [] });
		}

		const now = Date.now();
		const results: { titleId: string; available: boolean }[] = [];
		const toCheck: { titleId: string; imdbId: string; type: "movie" | "tv" }[] = [];

		// Phase 1: Check Turso cache for recent RD checks
		for (const title of titles.slice(0, 50)) {
			const cached = await db
				.select({
					rdAvailable: enrichmentCache.rdAvailable,
					rdCheckedAt: enrichmentCache.rdCheckedAt,
				})
				.from(enrichmentCache)
				.where(eq(enrichmentCache.titleId, title.titleId))
				.get();

			if (cached?.rdCheckedAt && now - cached.rdCheckedAt < RD_CACHE_TTL_MS) {
				results.push({
					titleId: title.titleId,
					available: cached.rdAvailable === 1,
				});
				continue;
			}

			// Need to check — resolve IMDB ID first
			const imdbId = await getImdbId(title.titleId, title.type, title.tmdbId);
			if (imdbId) {
				toCheck.push({
					titleId: title.titleId,
					imdbId,
					type: title.type,
				});
			} else {
				results.push({ titleId: title.titleId, available: false });
			}
		}

		// Phase 2: Check Torrentio + RD for cache misses (with delay between calls)
		for (const item of toCheck) {
			const hashes = await getTorrentioHashes(item.type, item.imdbId);
			const available = await checkRdAvailability(hashes);

			results.push({ titleId: item.titleId, available });

			// Cache result in Turso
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

			// Small delay between Torrentio calls to be respectful
			if (toCheck.indexOf(item) < toCheck.length - 1) {
				await new Promise((r) => setTimeout(r, 50));
			}
		}

		return NextResponse.json({ results });
	} catch (error) {
		console.error("RD check error:", error);
		return NextResponse.json({ results: [] }, { status: 500 });
	}
}
