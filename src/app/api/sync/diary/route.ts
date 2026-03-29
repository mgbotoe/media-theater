import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validateSyncRequest } from "@/lib/db/auth";
import {
	countDiaryItems,
	getDistinctTvShowIds,
	pullDiaryIds,
	pullDiaryItems,
	pushDiaryItems,
} from "@/lib/db/sync-helpers";

export async function POST(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { items } = (await request.json()) as {
		items: Parameters<typeof pushDiaryItems>[0];
	};
	const result = await pushDiaryItems(items.map((item) => ({ ...item, userId: auth.userId })));
	return NextResponse.json(result);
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
