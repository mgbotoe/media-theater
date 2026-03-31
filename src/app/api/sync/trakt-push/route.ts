import { and, eq, isNull } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validateSyncRequest } from "@/lib/db/auth";
import { db } from "@/lib/db/client";
import { diaryEntries } from "@/lib/db/schema";
import { pushToTraktHistory, pushToTraktRatings } from "@/lib/trakt";

const BATCH_LIMIT = 50;

/**
 * POST /api/sync/trakt-push
 * Retry sweep: pushes all unsynced CineVault-origin diary entries to Trakt.
 * Called by TraktAutoSync after the regular pull cycle.
 */
export async function POST(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	// Query unsynced entries: source='cinevault', traktSyncedAt IS NULL, not deleted
	const unsynced = await db
		.select({
			id: diaryEntries.id,
			titleId: diaryEntries.titleId,
			mediaType: diaryEntries.mediaType,
			watchedAt: diaryEntries.watchedAt,
			rating: diaryEntries.rating,
		})
		.from(diaryEntries)
		.where(
			and(
				eq(diaryEntries.userId, auth.userId),
				eq(diaryEntries.source, "cinevault"),
				isNull(diaryEntries.traktSyncedAt),
				isNull(diaryEntries.deletedAt),
			),
		)
		.limit(BATCH_LIMIT)
		.all();

	if (unsynced.length === 0) {
		return NextResponse.json({ pushed: 0 });
	}

	const syncEntries = unsynced.map((item) => ({
		titleId: item.titleId,
		mediaType: item.mediaType as "movie" | "tv",
		watchedAt: item.watchedAt,
		rating: item.rating,
	}));

	try {
		const [historyResult, ratingsResult] = await Promise.allSettled([
			pushToTraktHistory(auth.accessToken, syncEntries),
			pushToTraktRatings(auth.accessToken, syncEntries),
		]);

		// Mark synced based on what actually succeeded
		const historyOk = historyResult.status === "fulfilled";
		const ratingsOk = ratingsResult.status === "fulfilled";

		if (historyOk) {
			const now = Date.now();
			// If ratings failed, only mark entries WITHOUT ratings as synced
			// (entries with ratings need a retry to push their ratings)
			const idsToMark = ratingsOk
				? unsynced.map((item) => item.id)
				: unsynced.filter((item) => !item.rating || item.rating === "").map((item) => item.id);

			for (let i = 0; i < idsToMark.length; i += 50) {
				const chunk = idsToMark.slice(i, i + 50);
				await Promise.all(
					chunk.map((id) =>
						db.update(diaryEntries).set({ traktSyncedAt: now }).where(eq(diaryEntries.id, id)),
					),
				);
			}
		}

		const historyAdded =
			historyResult.status === "fulfilled"
				? historyResult.value.added.movies + historyResult.value.added.episodes
				: 0;
		const ratingsAdded = ratingsResult.status === "fulfilled" ? ratingsResult.value.added : 0;

		console.log(
			`[TraktPush] sweep: ${unsynced.length} entries → ${historyAdded} history + ${ratingsAdded} ratings pushed`,
		);

		return NextResponse.json({
			pushed: unsynced.length,
			history: historyResult.status === "fulfilled" ? historyResult.value : null,
			ratings: ratingsResult.status === "fulfilled" ? ratingsResult.value : null,
			errors: {
				history: historyResult.status === "rejected" ? String(historyResult.reason) : null,
				ratings: ratingsResult.status === "rejected" ? String(ratingsResult.reason) : null,
			},
		});
	} catch (err) {
		console.error("[TraktPush] sweep error:", err);
		return NextResponse.json({ error: "Push failed" }, { status: 500 });
	}
}
