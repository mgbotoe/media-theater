import { eq, sql } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAiWatchlistOrganization } from "@/lib/ai";
import { validateAiRequest } from "@/lib/ai-guard";
import { db } from "@/lib/db/client";
import { aiCache } from "@/lib/db/schema";

const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours — refreshes with time-of-day context

/** Hash titles + time period for cache invalidation */
function hashTitles(titles: { title: string }[]): string {
	const now = new Date();
	// Include day + time-of-day bucket (morning/afternoon/evening/night) in hash
	// so sections refresh when context changes
	const timeBucket = `${now.toDateString()}-${now.getHours() < 12 ? "am" : now.getHours() < 17 ? "afternoon" : "evening"}`;
	const str =
		titles
			.map((t) => t.title)
			.sort()
			.join("|") +
		"|" +
		timeBucket;
	let hash = 0;
	for (let i = 0; i < str.length; i++) {
		const char = str.charCodeAt(i);
		hash = ((hash << 5) - hash + char) | 0;
	}
	return String(hash);
}

async function ensureTable() {
	try {
		await db.run(
			sql`CREATE TABLE IF NOT EXISTS ai_cache (key TEXT PRIMARY KEY, data TEXT NOT NULL, content_hash TEXT NOT NULL, cached_at INTEGER NOT NULL)`,
		);
	} catch {
		// table may already exist
	}
}

export async function POST(request: NextRequest) {
	const rateLimited = validateAiRequest(request);
	if (rateLimited) return rateLimited;

	try {
		const body = (await request.json()) as {
			titles: { title: string; year: number | null; type: "movie" | "tv" }[];
			watchedTitles?: string[];
			force?: boolean;
		};

		if (!body.titles || !Array.isArray(body.titles) || body.titles.length === 0) {
			return NextResponse.json({ sections: [] });
		}

		const titles = body.titles.slice(0, 40);
		const contentHash = hashTitles(titles);
		const cacheKey = "watchlist-organize";
		const now = Date.now();

		// Check cache (skip if force=true)
		await ensureTable();
		if (!body.force) {
			try {
				const cached = await db.select().from(aiCache).where(eq(aiCache.key, cacheKey)).get();

				if (cached && cached.contentHash === contentHash && now - cached.cachedAt < CACHE_TTL_MS) {
					const sections = JSON.parse(cached.data);
					return NextResponse.json({ sections, cached: true });
				}
			} catch {
				// cache miss, continue to AI
			}
		}

		// Call AI
		const sections = await getAiWatchlistOrganization(titles, body.watchedTitles);

		// Store in cache
		if (sections.length > 0) {
			try {
				await db
					.insert(aiCache)
					.values({
						key: cacheKey,
						data: JSON.stringify(sections),
						contentHash,
						cachedAt: now,
					})
					.onConflictDoUpdate({
						target: aiCache.key,
						set: {
							data: JSON.stringify(sections),
							contentHash,
							cachedAt: now,
						},
					});
			} catch {
				// cache write failure is non-fatal
			}
		}

		return NextResponse.json({ sections });
	} catch (error) {
		console.error("Watchlist organize error:", error);
		return NextResponse.json({ sections: [] }, { status: 500 });
	}
}
