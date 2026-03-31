import { and, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validatePublicRead, validateSyncRequest } from "@/lib/db/auth";
import { db } from "@/lib/db/client";
import { dubPreferences } from "@/lib/db/schema";

/** POST: Set dub preference for a title */
export async function POST(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		const body = (await request.json()) as {
			tmdbId?: number;
			mediaType?: string;
			watchDubbed?: boolean;
		};

		if (!body.tmdbId || !body.mediaType || body.watchDubbed === undefined) {
			return NextResponse.json(
				{ error: "tmdbId, mediaType, and watchDubbed are required" },
				{ status: 400 },
			);
		}

		const now = Date.now();
		await db
			.insert(dubPreferences)
			.values({
				userId: auth.userId,
				tmdbId: body.tmdbId,
				mediaType: body.mediaType,
				watchDubbed: body.watchDubbed ? 1 : 0,
				updatedAt: now,
			})
			.onConflictDoUpdate({
				target: [dubPreferences.userId, dubPreferences.tmdbId],
				set: { watchDubbed: body.watchDubbed ? 1 : 0, updatedAt: now },
			});

		return NextResponse.json({ success: true });
	} catch (error) {
		console.error("Dub preference error:", error);
		return NextResponse.json({ error: "Failed to save preference" }, { status: 500 });
	}
}

/** GET: Pull user's dub preferences */
export async function GET(request: NextRequest) {
	const auth = await validatePublicRead(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		const prefs = await db
			.select()
			.from(dubPreferences)
			.where(eq(dubPreferences.userId, auth.userId))
			.all();

		return NextResponse.json({
			preferences: prefs.map((p) => ({
				tmdbId: p.tmdbId,
				mediaType: p.mediaType,
				watchDubbed: p.watchDubbed === 1,
			})),
		});
	} catch (error) {
		console.error("Dub preference error:", error);
		return NextResponse.json({ error: "Failed to fetch preferences" }, { status: 500 });
	}
}
