import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validateSyncRequest } from "@/lib/db/auth";
import { addToTraktWatchlist } from "@/lib/trakt";

export async function POST(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	let body: { items: { tmdbId: number; mediaType: "movie" | "tv" }[] };
	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
	}

	const { items } = body;
	if (!Array.isArray(items) || items.length === 0) {
		return NextResponse.json({ error: "Missing or empty items array" }, { status: 400 });
	}

	const result = await addToTraktWatchlist(auth.accessToken, items);

	// No Turso watchlist cache table exists — auto-sync via getTraktWatchlist will pick up the new entries.

	return NextResponse.json({
		added: result.added,
		existing: result.existing,
		not_found: result.not_found,
		...(auth.newToken ? { newToken: auth.newToken } : {}),
	});
}
