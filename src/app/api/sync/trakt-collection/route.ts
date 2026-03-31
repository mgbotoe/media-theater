import { and, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validatePublicRead, validateSyncRequest } from "@/lib/db/auth";
import { db } from "@/lib/db/client";
import { traktCollection } from "@/lib/db/schema";
import { getTraktCollection } from "@/lib/trakt";
import { slugify } from "@/lib/utils";

/**
 * POST /api/sync/trakt-collection
 * Pull collection from Trakt (movies + shows) and store in Turso.
 * Full replace — Trakt collection endpoint returns all items, not incremental.
 */
export async function POST(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		const [movies, shows] = await Promise.all([
			getTraktCollection(auth.accessToken, "movies"),
			getTraktCollection(auth.accessToken, "shows"),
		]);

		const now = Date.now();
		let synced = 0;

		for (const item of movies) {
			const tmdbId = item.movie?.ids.tmdb;
			if (!tmdbId) continue;

			await db
				.insert(traktCollection)
				.values({
					userId: auth.userId,
					titleId: slugify("movie", tmdbId),
					title: item.movie!.title,
					mediaType: "movie",
					year: item.movie!.year ?? null,
					collectedAt: item.collected_at,
					updatedAt: now,
				})
				.onConflictDoUpdate({
					target: [traktCollection.userId, traktCollection.titleId],
					set: {
						title: item.movie!.title,
						year: item.movie!.year ?? null,
						collectedAt: item.collected_at,
						updatedAt: now,
					},
				});
			synced++;
		}

		for (const item of shows) {
			const tmdbId = item.show?.ids.tmdb;
			if (!tmdbId) continue;

			await db
				.insert(traktCollection)
				.values({
					userId: auth.userId,
					titleId: slugify("tv", tmdbId),
					title: item.show!.title,
					mediaType: "tv",
					year: item.show!.year ?? null,
					collectedAt: item.collected_at,
					updatedAt: now,
				})
				.onConflictDoUpdate({
					target: [traktCollection.userId, traktCollection.titleId],
					set: {
						title: item.show!.title,
						year: item.show!.year ?? null,
						collectedAt: item.collected_at,
						updatedAt: now,
					},
				});
			synced++;
		}

		console.log(
			`[TraktCollection] Synced ${synced} items (${movies.length} movies, ${shows.length} shows)`,
		);

		return NextResponse.json({ synced });
	} catch (err) {
		console.error("[TraktCollection] error:", err);
		return NextResponse.json({ error: "Collection sync failed" }, { status: 500 });
	}
}

/**
 * GET /api/sync/trakt-collection
 * Pull stored collection from Turso.
 */
export async function GET(request: NextRequest) {
	const auth = await validatePublicRead(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const items = await db
		.select()
		.from(traktCollection)
		.where(eq(traktCollection.userId, auth.userId))
		.all();

	return NextResponse.json({ items });
}
