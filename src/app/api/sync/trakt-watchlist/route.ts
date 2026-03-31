import { and, eq, isNull } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validatePublicRead, validateSyncRequest } from "@/lib/db/auth";
import { db } from "@/lib/db/client";
import { traktWatchlist } from "@/lib/db/schema";
import { getTraktWatchlist } from "@/lib/trakt";
import { slugify } from "@/lib/utils";

/**
 * POST /api/sync/trakt-watchlist
 * Pull watchlist from Trakt and store in Turso.
 * Handles adds and removes (soft-delete items no longer on Trakt).
 */
export async function POST(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		const items = await getTraktWatchlist(auth.accessToken);
		const now = Date.now();

		// Build set of current Trakt watchlist titleIds
		const currentIds = new Set<string>();
		const upserts: {
			titleId: string;
			title: string;
			mediaType: string;
			year: number | null;
			listedAt: string;
		}[] = [];

		for (const item of items) {
			const tmdbId = item.movie?.ids.tmdb ?? item.show?.ids.tmdb;
			if (!tmdbId) continue;

			const mediaType = item.type === "movie" ? "movie" : "tv";
			const titleId = slugify(mediaType, tmdbId);
			currentIds.add(titleId);

			upserts.push({
				titleId,
				title: item.movie?.title ?? item.show?.title ?? "Unknown",
				mediaType,
				year: item.movie?.year ?? item.show?.year ?? null,
				listedAt: item.listed_at,
			});
		}

		// Upsert all current items (restore any previously soft-deleted)
		for (const item of upserts) {
			await db
				.insert(traktWatchlist)
				.values({
					userId: auth.userId,
					titleId: item.titleId,
					title: item.title,
					mediaType: item.mediaType,
					year: item.year,
					listedAt: item.listedAt,
					updatedAt: now,
					deletedAt: null,
				})
				.onConflictDoUpdate({
					target: [traktWatchlist.userId, traktWatchlist.titleId],
					set: {
						title: item.title,
						year: item.year,
						listedAt: item.listedAt,
						updatedAt: now,
						deletedAt: null,
					},
				});
		}

		// Soft-delete items no longer on Trakt watchlist
		const existing = await db
			.select({ titleId: traktWatchlist.titleId })
			.from(traktWatchlist)
			.where(and(eq(traktWatchlist.userId, auth.userId), isNull(traktWatchlist.deletedAt)))
			.all();

		let removed = 0;
		for (const row of existing) {
			if (!currentIds.has(row.titleId)) {
				await db
					.update(traktWatchlist)
					.set({ deletedAt: now, updatedAt: now })
					.where(
						and(eq(traktWatchlist.userId, auth.userId), eq(traktWatchlist.titleId, row.titleId)),
					);
				removed++;
			}
		}

		console.log(
			`[TraktWatchlist] Synced ${upserts.length} items, removed ${removed} stale entries`,
		);

		return NextResponse.json({ synced: upserts.length, removed });
	} catch (err) {
		console.error("[TraktWatchlist] error:", err);
		return NextResponse.json({ error: "Watchlist sync failed" }, { status: 500 });
	}
}

/**
 * GET /api/sync/trakt-watchlist
 * Pull stored watchlist from Turso.
 */
export async function GET(request: NextRequest) {
	const auth = await validatePublicRead(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const items = await db
		.select()
		.from(traktWatchlist)
		.where(and(eq(traktWatchlist.userId, auth.userId), isNull(traktWatchlist.deletedAt)))
		.all();

	return NextResponse.json({ items });
}
