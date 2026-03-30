import { eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAiYearReview } from "@/lib/ai";
import { validateAiRequest } from "@/lib/ai-guard";
import { db } from "@/lib/db/client";
import { aiCache } from "@/lib/db/schema";

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours — year review doesn't change often

/** Simple hash of input stats for cache invalidation */
function hashStats(stats: Record<string, unknown>): string {
	const str = JSON.stringify(stats);
	let hash = 0;
	for (let i = 0; i < str.length; i++) {
		const char = str.charCodeAt(i);
		hash = ((hash << 5) - hash + char) | 0;
	}
	return String(hash);
}

export async function POST(request: NextRequest) {
	const guardResult = validateAiRequest(request);
	if (guardResult) return guardResult;

	try {
		const body = await request.json();
		const {
			totalWatched,
			movies,
			tvShows,
			totalHours,
			topGenres,
			topDirectors,
			topRated,
			hiddenGems,
			ratingBreakdown,
			decadeTop,
			countries,
			peakMonth,
			movieTvSplit,
			avgRating,
		} = body;

		const watchedCount = typeof totalWatched === "number" ? totalWatched : Number(totalWatched);
		if (!watchedCount || Number.isNaN(watchedCount) || watchedCount < 5) {
			return NextResponse.json(
				{ error: "Need at least 5 diary entries for a year review" },
				{ status: 400 },
			);
		}

		const stats = {
			totalWatched,
			movies,
			tvShows,
			totalHours,
			topGenres,
			topDirectors,
			topRated,
			hiddenGems,
			ratingBreakdown,
			decadeTop,
			countries,
			peakMonth,
			movieTvSplit,
			avgRating,
		};
		const contentHash = hashStats(stats);
		// Validate year to prevent cache key injection
		const yearStr = typeof body.year === "number" ? String(body.year) : "all";
		const cacheKey = `year-review-${yearStr}`;
		const now = Date.now();

		// Check cache (skip if force=true)
		if (!body.force) {
			try {
				const cached = await db.select().from(aiCache).where(eq(aiCache.key, cacheKey)).get();

				if (cached && cached.contentHash === contentHash && now - cached.cachedAt < CACHE_TTL_MS) {
					const review = JSON.parse(cached.data);
					return NextResponse.json({ ...review, cached: true });
				}
			} catch {
				// cache miss, continue to AI
			}
		}

		const review = await getAiYearReview({
			totalWatched,
			movies,
			tvShows,
			totalHours: totalHours || 0,
			topGenres: topGenres || [],
			topDirectors: topDirectors || [],
			topRated: topRated || [],
			hiddenGems: hiddenGems || [],
			ratingBreakdown: ratingBreakdown || "mixed",
			decadeTop: decadeTop || "mixed",
			countries: countries || [],
			peakMonth: peakMonth || "",
			movieTvSplit: movieTvSplit || "",
			avgRating: avgRating || "mixed",
		});

		if (!review) {
			return NextResponse.json({ error: "Failed to generate review" }, { status: 500 });
		}

		// Store in cache
		try {
			const serialized = JSON.stringify(review);
			await db
				.insert(aiCache)
				.values({
					key: cacheKey,
					data: serialized,
					contentHash,
					cachedAt: now,
				})
				.onConflictDoUpdate({
					target: aiCache.key,
					set: {
						data: serialized,
						contentHash,
						cachedAt: now,
					},
				});
		} catch {
			// cache write failure is non-fatal
		}

		return NextResponse.json(review);
	} catch {
		return NextResponse.json({ error: "Failed to generate review" }, { status: 500 });
	}
}
