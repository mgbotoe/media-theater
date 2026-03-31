import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validatePublicRead, validateSyncRequest } from "@/lib/db/auth";
import { pullAllTraktProgress, pushTraktProgressItems } from "@/lib/db/sync-helpers";

export async function POST(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	let body: {
		items: {
			tmdbId: number;
			progressData: string;
			remaining: number;
			showMeta: string | null;
			cachedAt: number;
			updatedAt: number;
		}[];
	};
	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
	}

	const items = body.items;
	if (!Array.isArray(items)) {
		return NextResponse.json({ error: "Missing items array" }, { status: 400 });
	}

	await pushTraktProgressItems(items.map((item) => ({ ...item, userId: auth.userId })));

	return NextResponse.json({ pushed: items.length });
}

export async function GET(request: NextRequest) {
	const auth = await validatePublicRead(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const rows = await pullAllTraktProgress(auth.userId);

	// Parse JSON fields for client consumption — skip rows with corrupt data
	const items: {
		tmdbId: number;
		progress: unknown;
		remaining: number;
		show: unknown;
		cachedAt: number;
		updatedAt: number;
	}[] = [];
	for (const row of rows) {
		try {
			items.push({
				tmdbId: row.tmdbId,
				progress: JSON.parse(row.progressData),
				remaining: row.remaining,
				show: row.showMeta ? JSON.parse(row.showMeta) : undefined,
				cachedAt: row.cachedAt,
				updatedAt: row.updatedAt,
			});
		} catch {
			console.error(`[TraktProgress] Corrupt data for tmdbId ${row.tmdbId}, skipping`);
		}
	}

	return NextResponse.json({ items });
}
