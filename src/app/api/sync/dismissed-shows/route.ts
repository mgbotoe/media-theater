import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validatePublicRead, validateSyncRequest } from "@/lib/db/auth";
import { pullDismissedShows, pushDismissedShows } from "@/lib/db/sync-helpers";
import { getTraktHiddenShows, hideShowOnTrakt, unhideShowOnTrakt } from "@/lib/trakt-hidden";
import { resolveTraktId } from "@/lib/trakt-progress";

interface DismissedItem {
	tmdbId: number;
	dismissedAt: number;
	updatedAt: number;
	deletedAt: number | null;
}

export async function POST(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { items, accessToken } = (await request.json()) as {
		items: DismissedItem[];
		accessToken?: string;
	};

	// Push to Turso
	await pushDismissedShows(items.map((item) => ({ ...item, userId: auth.userId })));

	// Sync to Trakt if token provided
	let traktErrors = 0;
	if (accessToken) {
		for (const item of items) {
			const traktId = await resolveTraktId(item.tmdbId, accessToken);
			if (!traktId) continue;

			const ok = item.deletedAt
				? await unhideShowOnTrakt(traktId, accessToken)
				: await hideShowOnTrakt(traktId, accessToken);
			if (!ok) traktErrors++;
		}
	}

	return NextResponse.json({ pushed: items.length, traktErrors });
}

export async function GET(request: NextRequest) {
	const auth = await validatePublicRead(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const includeTrakt = request.nextUrl.searchParams.get("includeTrakt") === "true";
	const accessToken = request.headers.get("X-Trakt-Token");
	const since = Number(request.nextUrl.searchParams.get("since") ?? "0");

	// Pull from Turso
	const tursoItems = await pullDismissedShows(auth.userId, since);

	// Optionally merge Trakt hidden items
	if (includeTrakt && accessToken) {
		const traktHidden = await getTraktHiddenShows(accessToken);
		const now = Date.now();
		const existingTmdbIds = new Set(tursoItems.map((i) => i.tmdbId));

		const newFromTrakt = traktHidden
			.filter((h) => h.tmdbId !== null && !existingTmdbIds.has(h.tmdbId))
			.map((h) => ({
				userId: auth.userId,
				tmdbId: h.tmdbId!,
				dismissedAt: now,
				updatedAt: now,
				deletedAt: null,
			}));

		if (newFromTrakt.length > 0) {
			await pushDismissedShows(newFromTrakt);
			tursoItems.push(...newFromTrakt);
		}
	}

	return NextResponse.json({ items: tursoItems });
}
