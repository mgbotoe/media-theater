import { eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAiSummary } from "@/lib/ai";
import { validateAiRequest } from "@/lib/ai-guard";
import { db } from "@/lib/db/client";
import { aiCache } from "@/lib/db/schema";

const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days — title summaries don't change

export async function POST(request: NextRequest) {
	const guardResponse = validateAiRequest(request);
	if (guardResponse) return guardResponse;

	try {
		const body = await request.json();
		const { title, year, overview, genres } = body as {
			title: string;
			year: number | null;
			overview: string;
			genres: string[];
		};

		if (!title || typeof title !== "string") {
			return NextResponse.json({ error: "Title is required" }, { status: 400 });
		}

		// Validate and sanitize inputs
		const safeTitle = title.slice(0, 200);
		const safeOverview = typeof overview === "string" ? overview : "";
		const safeGenres = Array.isArray(genres)
			? genres.filter((g): g is string => typeof g === "string")
			: [];

		const cacheKey = `summary-${safeTitle.toLowerCase()}-${year ?? ""}`;
		const now = Date.now();

		// Check cache
		try {
			const cached = await db.select().from(aiCache).where(eq(aiCache.key, cacheKey)).get();
			if (cached && now - cached.cachedAt < CACHE_TTL_MS) {
				return NextResponse.json({ summary: JSON.parse(cached.data), cached: true });
			}
		} catch {
			// cache miss
		}

		const summary = await getAiSummary(safeTitle, year, safeOverview, safeGenres);
		if (!summary) {
			return NextResponse.json({ error: "Failed to generate summary" }, { status: 500 });
		}

		// Store in cache
		try {
			const serialized = JSON.stringify(summary);
			await db
				.insert(aiCache)
				.values({
					key: cacheKey,
					data: serialized,
					contentHash: cacheKey,
					cachedAt: now,
				})
				.onConflictDoUpdate({
					target: aiCache.key,
					set: { data: serialized, cachedAt: now },
				});
		} catch {
			// cache write failure is non-fatal
		}

		return NextResponse.json({ summary });
	} catch (error) {
		console.error("AI summary error:", error);
		return NextResponse.json({ error: "Failed to generate summary" }, { status: 500 });
	}
}
