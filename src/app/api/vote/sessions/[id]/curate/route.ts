import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validateAiRequest } from "@/lib/ai-guard";
import { getAiVoteNightPicks } from "@/lib/ai-vote";
import { validateSyncRequest } from "@/lib/db/auth";
import { createCard, getPastSessionTitles, getSession } from "@/lib/db/vote-helpers";
import { lookupAiTitle } from "@/lib/enrich";

interface RouteParams {
	params: Promise<{ id: string }>;
}

/** POST: AI curates picks for a session theme */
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
		if (session.userId !== auth.userId) {
			return NextResponse.json({ error: "Only the host can curate" }, { status: 403 });
		}
		if (session.status !== "open") {
			return NextResponse.json({ error: "Session is closed" }, { status: 400 });
		}

		const theme = session.theme ?? session.title;
		const excludeTitles = await getPastSessionTitles(auth.userId);
		const picks = await getAiVoteNightPicks(theme, excludeTitles);

		if (picks.length === 0) {
			return NextResponse.json({ error: "AI couldn't generate picks" }, { status: 500 });
		}

		// Look up each pick on TMDB and create convince cards
		const cards = await Promise.all(
			picks.map(async (pick) => {
				const lookup = await lookupAiTitle(pick.title, pick.year, pick.type).catch(() => null);
				return createCard({
					userId: auth.userId,
					titleId: lookup?.id ?? `${pick.type}-0`,
					title: pick.title,
					year: pick.year,
					mediaType: pick.type,
					posterPath: lookup?.posterPath ?? null,
					backdropPath: lookup?.backdropPath ?? null,
					genres: lookup?.genres ?? [],
					score: lookup?.score ?? null,
					episodeCount: null,
					runtime: null,
					pitch: pick.pitch,
					vibeTags: pick.vibe_tags,
					sessionId: id,
				});
			}),
		);

		return NextResponse.json({ cards });
	} catch (error) {
		console.error("Curate error:", error);
		return NextResponse.json({ error: "Failed to curate picks" }, { status: 500 });
	}
}
