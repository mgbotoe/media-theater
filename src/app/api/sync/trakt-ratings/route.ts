import { and, eq, isNull, or } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validateSyncRequest } from "@/lib/db/auth";
import { db } from "@/lib/db/client";
import { diaryEntries } from "@/lib/db/schema";
import { getTraktRatings, traktScoreToEmoji } from "@/lib/trakt";
import { slugify } from "@/lib/utils";

/**
 * POST /api/sync/trakt-ratings
 * Pull ratings from Trakt and fill empty diary entry ratings.
 * Supports incremental sync via `startDate` in request body.
 * CineVault ratings win — only fills entries with no rating.
 */
export async function POST(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		// Optional incremental sync — only pull ratings added/changed since this date
		let startDate: string | undefined;
		try {
			const body = (await request.json()) as { startDate?: string };
			startDate = body.startDate;
		} catch {
			// Empty body is fine — full pull
		}

		// Pull ratings for movies and shows in parallel
		const [movieRatings, showRatings] = await Promise.all([
			getTraktRatings(auth.accessToken, "movies", startDate),
			getTraktRatings(auth.accessToken, "shows", startDate),
		]);

		// Build a map: titleId → emoji rating
		const ratingMap = new Map<string, string>();
		for (const r of movieRatings) {
			if (!r.movie?.ids.tmdb) continue;
			const emoji = traktScoreToEmoji(r.rating);
			if (emoji) ratingMap.set(slugify("movie", r.movie.ids.tmdb), emoji);
		}
		for (const r of showRatings) {
			if (!r.show?.ids.tmdb) continue;
			const emoji = traktScoreToEmoji(r.rating);
			if (emoji) ratingMap.set(slugify("tv", r.show.ids.tmdb), emoji);
		}

		if (ratingMap.size === 0) {
			return NextResponse.json({ updated: 0 });
		}

		// Find diary entries with empty ratings that match Trakt-rated titles
		const unrated = await db
			.select({ id: diaryEntries.id, titleId: diaryEntries.titleId })
			.from(diaryEntries)
			.where(
				and(
					eq(diaryEntries.userId, auth.userId),
					isNull(diaryEntries.deletedAt),
					or(eq(diaryEntries.rating, ""), isNull(diaryEntries.rating)),
				),
			)
			.all();

		let updated = 0;
		const now = Date.now();
		for (const entry of unrated) {
			const emoji = ratingMap.get(entry.titleId);
			if (!emoji) continue;

			await db
				.update(diaryEntries)
				.set({ rating: emoji, updatedAt: now })
				.where(eq(diaryEntries.id, entry.id));
			updated++;
		}

		console.log(
			`[TraktRatingPull] ${ratingMap.size} Trakt ratings → ${updated} diary entries updated${startDate ? ` (incremental from ${startDate})` : ""}`,
		);

		return NextResponse.json({
			traktRatings: ratingMap.size,
			updated,
		});
	} catch (err) {
		console.error("[TraktRatingPull] error:", err);
		return NextResponse.json({ error: "Rating pull failed" }, { status: 500 });
	}
}
