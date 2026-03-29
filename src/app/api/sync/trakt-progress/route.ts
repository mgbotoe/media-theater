import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validateSyncRequest } from "@/lib/db/auth";
import { pullAllTraktProgress, pushTraktProgressItems } from "@/lib/db/sync-helpers";

export async function POST(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { items } = (await request.json()) as {
		items: {
			tmdbId: number;
			progressData: string;
			remaining: number;
			showMeta: string | null;
			cachedAt: number;
			updatedAt: number;
		}[];
	};

	await pushTraktProgressItems(items.map((item) => ({ ...item, userId: auth.userId })));

	return NextResponse.json({ pushed: items.length });
}

export async function GET(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const rows = await pullAllTraktProgress(auth.userId);

	// Parse JSON fields for client consumption
	const items = rows.map((row) => ({
		tmdbId: row.tmdbId,
		progress: JSON.parse(row.progressData),
		remaining: row.remaining,
		show: row.showMeta ? JSON.parse(row.showMeta) : undefined,
		cachedAt: row.cachedAt,
		updatedAt: row.updatedAt,
	}));

	return NextResponse.json({ items });
}
