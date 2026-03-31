import { inArray } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { after, NextResponse } from "next/server";
import { validatePublicRead, validateSyncRequest } from "@/lib/db/auth";
import { db } from "@/lib/db/client";
import { diaryEntries } from "@/lib/db/schema";
import {
	countDiaryItems,
	getDistinctTvShowIds,
	pullDiaryIds,
	pullDiaryItems,
	pushDiaryItems,
} from "@/lib/db/sync-helpers";
import { pushToTraktHistory, pushToTraktRatings } from "@/lib/trakt";
import { parseSlug } from "@/lib/utils";

export async function POST(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	let body: { items: Parameters<typeof pushDiaryItems>[0] };
	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
	}

	const { items } = body;
	if (!Array.isArray(items)) {
		return NextResponse.json({ error: "Missing items array" }, { status: 400 });
	}

	const result = await pushDiaryItems(items.map((item) => ({ ...item, userId: auth.userId })));

	// Bug 13 fix: use after() so the push survives after response is sent in serverless
	const traktItems = items.filter(
		(item) => (item.source === "cinevault" || !item.source) && !item.deletedAt,
	);
	if (traktItems.length > 0 && auth.accessToken) {
		const accessToken = auth.accessToken;
		after(async () => {
			try {
				await pushToTrakt(accessToken, traktItems);
			} catch (err) {
				console.error("[TraktPush] inline push failed:", err);
			}
		});
	}

	return NextResponse.json(result);
}

/** Fire-and-forget push to Trakt + mark synced in Turso */
async function pushToTrakt(
	accessToken: string,
	items: Array<{
		id: string;
		titleId: string;
		mediaType: string;
		watchedAt: string;
		rating?: string | null;
	}>,
) {
	const syncEntries = items.map((item) => ({
		titleId: item.titleId,
		mediaType: item.mediaType as "movie" | "tv",
		watchedAt: item.watchedAt,
		rating: item.rating,
	}));

	const [historyResult, ratingsResult] = await Promise.allSettled([
		pushToTraktHistory(accessToken, syncEntries),
		pushToTraktRatings(accessToken, syncEntries),
	]);

	// Mark synced on fulfilled (even when added=0 — idempotent success still means Trakt has it)
	// Exclude not_found items that Trakt couldn't match
	if (historyResult.status === "fulfilled") {
		const { added, notFoundTmdbIds } = historyResult.value;
		console.log("[TraktPush] history:", added);

		const notFoundSet = new Set(notFoundTmdbIds);
		const syncedIds = items
			.filter((item) => {
				const parsed = parseSlug(item.titleId);
				return parsed !== null && !notFoundSet.has(parsed.tmdbId);
			})
			.map((item) => item.id);

		if (syncedIds.length > 0) {
			const now = Date.now();
			await db
				.update(diaryEntries)
				.set({ traktSyncedAt: now })
				.where(inArray(diaryEntries.id, syncedIds));
		}
	}

	if (ratingsResult.status === "fulfilled" && ratingsResult.value.added > 0) {
		console.log("[TraktPush] ratings:", ratingsResult.value);
	}
}

export async function GET(request: NextRequest) {
	const auth = await validatePublicRead(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	// Count-only mode for verification
	if (request.nextUrl.searchParams.get("count") === "true") {
		const total = await countDiaryItems(auth.userId);
		return NextResponse.json({ count: total });
	}

	// Distinct TV show IDs from Turso (for progress sync)
	if (request.nextUrl.searchParams.get("tv-shows") === "true") {
		const ids = await getDistinctTvShowIds(auth.userId);
		return NextResponse.json({ ids });
	}

	// Include newToken in response if token was recovered/refreshed
	const tokenPayload = auth.newToken ? { newToken: auth.newToken } : {};

	// Lightweight IDs-only mode for watchedIds Set
	if (request.nextUrl.searchParams.get("fields") === "ids") {
		const items = await pullDiaryIds(auth.userId);
		return NextResponse.json({ items, ...tokenPayload });
	}

	const since = Number(request.nextUrl.searchParams.get("since") ?? "0");
	const items = await pullDiaryItems(auth.userId, since);
	return NextResponse.json({ items, ...tokenPayload });
}
