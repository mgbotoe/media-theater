import { and, asc, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { generateShowArcs } from "@/lib/ai-arcs";
import { validateAiRequest } from "@/lib/ai-guard";
import { validateSyncRequest } from "@/lib/db/auth";
import { db } from "@/lib/db/client";
import { showArcs, showArcsMeta } from "@/lib/db/schema";

/** GET /api/ai/arcs?tmdbId=X — return cached arcs or { arcs: null } */
export async function GET(request: NextRequest) {
	const { searchParams } = new URL(request.url);
	const tmdbIdParam = searchParams.get("tmdbId");
	if (!tmdbIdParam) {
		return NextResponse.json({ error: "tmdbId is required" }, { status: 400 });
	}

	const tmdbId = Number(tmdbIdParam);
	if (!Number.isInteger(tmdbId) || tmdbId <= 0) {
		return NextResponse.json({ error: "Invalid tmdbId" }, { status: 400 });
	}

	try {
		const [arcs, meta] = await Promise.all([
			db
				.select()
				.from(showArcs)
				.where(eq(showArcs.tmdbId, tmdbId))
				.orderBy(asc(showArcs.sortOrder)),
			db.select().from(showArcsMeta).where(eq(showArcsMeta.tmdbId, tmdbId)).get(),
		]);

		if (arcs.length === 0) {
			return NextResponse.json({ arcs: null });
		}

		return NextResponse.json({ arcs, meta: meta ?? null });
	} catch (error) {
		console.error("Arc GET error:", error);
		return NextResponse.json({ error: "Failed to fetch arcs" }, { status: 500 });
	}
}

/** POST /api/ai/arcs — generate arcs via Claude + store in DB */
export async function POST(request: NextRequest) {
	const guardResponse = validateAiRequest(request);
	if (guardResponse) return guardResponse;

	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		const body = await request.json();
		const { tmdbId, title, totalEpisodes, seasonBreakdown } = body as {
			tmdbId: number;
			title: string;
			totalEpisodes: number;
			seasonBreakdown: string;
		};

		if (!tmdbId || !title || !totalEpisodes || !seasonBreakdown) {
			return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
		}

		const aiArcs = await generateShowArcs(title, totalEpisodes, seasonBreakdown);
		if (aiArcs.length === 0) {
			return NextResponse.json({ error: "Failed to generate arc breakdown" }, { status: 500 });
		}

		const now = Date.now();

		// Delete existing arcs for this show before inserting new ones
		await db.delete(showArcs).where(eq(showArcs.tmdbId, tmdbId));

		const arcRows = aiArcs.map((arc, index) => ({
			id: crypto.randomUUID().replace(/-/g, "").slice(0, 10),
			tmdbId,
			name: arc.name,
			startEpisode: arc.start_episode,
			endEpisode: arc.end_episode,
			description: arc.description,
			isFiller: arc.is_filler ? 1 : 0,
			sortOrder: index,
			source: "ai" as const,
			updatedAt: now,
		}));

		await db.insert(showArcs).values(arcRows);

		await db
			.insert(showArcsMeta)
			.values({
				tmdbId,
				totalEpisodes,
				generatedAt: now,
				userId: auth.userId,
			})
			.onConflictDoUpdate({
				target: showArcsMeta.tmdbId,
				set: { totalEpisodes, generatedAt: now, userId: auth.userId },
			});

		const savedArcs = await db
			.select()
			.from(showArcs)
			.where(eq(showArcs.tmdbId, tmdbId))
			.orderBy(asc(showArcs.sortOrder));

		return NextResponse.json({ arcs: savedArcs });
	} catch (error) {
		console.error("Arc POST error:", error);
		return NextResponse.json({ error: "Failed to generate arcs" }, { status: 500 });
	}
}

/** PUT /api/ai/arcs — manual arc edits */
export async function PUT(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		const body = await request.json();
		const { arcId, updates } = body as {
			arcId: string;
			updates: {
				name?: string;
				startEpisode?: number;
				endEpisode?: number;
				description?: string;
				isFiller?: boolean;
			};
		};

		if (!arcId) {
			return NextResponse.json({ error: "arcId is required" }, { status: 400 });
		}

		const setValues: Partial<typeof showArcs.$inferInsert> = {
			updatedAt: Date.now(),
			source: "manual",
		};

		if (updates.name !== undefined) setValues.name = updates.name;
		if (updates.startEpisode !== undefined) setValues.startEpisode = updates.startEpisode;
		if (updates.endEpisode !== undefined) setValues.endEpisode = updates.endEpisode;
		if (updates.description !== undefined) setValues.description = updates.description;
		if (updates.isFiller !== undefined) setValues.isFiller = updates.isFiller ? 1 : 0;

		await db
			.update(showArcs)
			.set(setValues)
			.where(and(eq(showArcs.id, arcId)));

		return NextResponse.json({ success: true });
	} catch (error) {
		console.error("Arc PUT error:", error);
		return NextResponse.json({ error: "Failed to update arc" }, { status: 500 });
	}
}
