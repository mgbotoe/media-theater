import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validateAiRequest } from "@/lib/ai-guard";
import { getAiConvincePitch } from "@/lib/ai-vote";
import { validateSyncRequest } from "@/lib/db/auth";
import { createCard, getSession } from "@/lib/db/vote-helpers";
import { enrichTitle } from "@/lib/enrich";
import { parseSlug } from "@/lib/utils";

interface RouteParams {
	params: Promise<{ id: string }>;
}

/** POST: Manually add a title to a session (with AI pitch) */
export async function POST(request: NextRequest, { params }: RouteParams) {
	const guardResponse = validateAiRequest(request);
	if (guardResponse) return guardResponse;

	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { id } = await params;

	try {
		const session = await getSession(id);
		if (!session) {
			return NextResponse.json({ error: "Session not found" }, { status: 404 });
		}
		if (session.status !== "open") {
			return NextResponse.json({ error: "Session is closed" }, { status: 400 });
		}

		const body = (await request.json()) as { titleId: string };
		if (!body.titleId) {
			return NextResponse.json({ error: "titleId is required" }, { status: 400 });
		}

		const parsed = parseSlug(body.titleId);
		if (!parsed) {
			return NextResponse.json({ error: "Invalid titleId format" }, { status: 400 });
		}

		const title = await enrichTitle(parsed.type, parsed.tmdbId);
		if (!title) {
			return NextResponse.json({ error: "Title not found" }, { status: 404 });
		}

		// Generate AI pitch
		const pitchData = await getAiConvincePitch(
			title.title,
			title.year,
			title.overview ?? "",
			title.genres,
		);

		const card = await createCard({
			userId: auth.userId,
			titleId: body.titleId,
			title: title.title,
			year: title.year,
			mediaType: parsed.type,
			posterPath: title.posterPath,
			backdropPath: title.backdropPath,
			genres: title.genres,
			score: title.score,
			episodeCount: null,
			runtime: title.runtime,
			pitch: pitchData?.pitch ?? "This one's worth your time.",
			vibeTags: pitchData?.vibe_tags ?? [],
			sessionId: id,
		});

		return NextResponse.json({ card });
	} catch (error) {
		console.error("Add card error:", error);
		return NextResponse.json({ error: "Failed to add card" }, { status: 500 });
	}
}
