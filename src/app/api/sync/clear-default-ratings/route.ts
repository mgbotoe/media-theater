import { and, eq, isNull } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { DEFAULT_IMPORT_RATING } from "@/lib/ratings";
import { validateSyncRequest } from "@/lib/db/auth";
import { db } from "@/lib/db/client";
import { diaryEntries } from "@/lib/db/schema";

/**
 * POST /api/sync/clear-default-ratings
 * One-time migration: clears the default "😊" rating on Trakt-imported
 * diary entries so the Trakt ratings sync can backfill actual scores.
 */
export async function POST(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		const now = Date.now();
		const result = await db
			.update(diaryEntries)
			.set({ rating: "", updatedAt: now })
			.where(
				and(
					eq(diaryEntries.userId, auth.userId),
					isNull(diaryEntries.deletedAt),
					eq(diaryEntries.source, "trakt"),
					eq(diaryEntries.rating, DEFAULT_IMPORT_RATING),
				),
			);

		const cleared = result.rowsAffected ?? 0;
		console.log(`[ClearDefaultRatings] Cleared ${cleared} default ratings for user ${auth.userId}`);

		return NextResponse.json({ cleared });
	} catch (err) {
		console.error("[ClearDefaultRatings] error:", err);
		return NextResponse.json({ error: "Failed to clear ratings" }, { status: 500 });
	}
}
