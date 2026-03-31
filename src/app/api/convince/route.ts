import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validateAiRequest } from "@/lib/ai-guard";
import { getAiConvincePitch } from "@/lib/ai-vote";
import { validateSyncRequest } from "@/lib/db/auth";
import { createCard } from "@/lib/db/vote-helpers";
import { enrichTitle } from "@/lib/enrich";
import { parseSlug } from "@/lib/utils";

/** POST: Generate a standalone convince card for any title */
export async function POST(request: NextRequest) {
	const guardResponse = validateAiRequest(request);
	if (guardResponse) return guardResponse;

	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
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
			sessionId: null,
		});

		return NextResponse.json({ card });
	} catch (error) {
		console.error("Convince card error:", error);
		return NextResponse.json({ error: "Failed to generate card" }, { status: 500 });
	}
}
