import { eq, inArray } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validateSyncRequest } from "@/lib/db/auth";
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

export async function POST(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { items } = (await request.json()) as {
		items: Parameters<typeof pushDiaryItems>[0];
	};
	const result = await pushDiaryItems(items.map((item) => ({ ...item, userId: auth.userId })));

	// Fire-and-forget: push CineVault-origin entries to Trakt
	const traktItems = items.filter(
		(item) => (item.source === "cinevault" || !item.source) && !item.deletedAt,
	);
	if (traktItems.length > 0 && auth.accessToken) {
		pushToTrakt(auth.accessToken, traktItems).catch((err) =>
			console.error("[TraktPush] inline push failed:", err),
		);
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

	// Mark successfully synced entries (only if Trakt actually added some)
	if (
		historyResult.status === "fulfilled" &&
		(historyResult.value.added.movies > 0 || historyResult.value.added.episodes > 0)
	) {
		const now = Date.now();
		const syncedIds = items.map((item) => item.id);
		await db
			.update(diaryEntries)
			.set({ traktSyncedAt: now })
			.where(inArray(diaryEntries.id, syncedIds));
	}

	if (historyResult.status === "fulfilled") {
		console.log("[TraktPush] history:", historyResult.value.added);
	}
	if (ratingsResult.status === "fulfilled" && ratingsResult.value.added > 0) {
		console.log("[TraktPush] ratings:", ratingsResult.value);
	}
}

export async function GET(request: NextRequest) {
	const auth = await validateSyncRequest(request);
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

	// Lightweight IDs-only mode for watchedIds Set
	if (request.nextUrl.searchParams.get("fields") === "ids") {
		const items = await pullDiaryIds(auth.userId);
		return NextResponse.json({ items });
	}

	const since = Number(request.nextUrl.searchParams.get("since") ?? "0");
	const items = await pullDiaryItems(auth.userId, since);
	return NextResponse.json({ items });
}
