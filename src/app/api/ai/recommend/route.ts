import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAiRecommendations } from "@/lib/ai";
import { validateAiRequest } from "@/lib/ai-guard";
import { lookupAiTitle } from "@/lib/enrich";
import { VALID_MOODS } from "@/lib/moods";
import type { MediaCard } from "@/types/media";

export async function POST(request: NextRequest) {
	const guardResponse = validateAiRequest(request);
	if (guardResponse) return guardResponse;

	try {
		const body = await request.json();
		const { mood, genres, type } = body as {
			mood: string;
			genres?: string[];
			type?: "movie" | "tv" | "any";
		};

		if (!mood || !VALID_MOODS.has(mood)) {
			return NextResponse.json({ error: "Invalid mood" }, { status: 400 });
		}

		const recommendations = await getAiRecommendations(mood, { genres, type });

		const cards: (MediaCard & { reason: string; vibe_tags: string[] })[] = [];
		const results = await Promise.allSettled(
			recommendations.map(async (rec) => {
				const lookup = await lookupAiTitle(rec.title, rec.year, rec.type);
				return { lookup, rec };
			}),
		);
		for (const r of results) {
			if (r.status !== "fulfilled") continue;
			const { lookup, rec } = r.value;
			cards.push({
				...lookup,
				title: rec.title,
				year: rec.year,
				mediaType: rec.type,
				genres: [],
				reason: rec.reason,
				vibe_tags: rec.vibe_tags,
			});
		}

		return NextResponse.json({ recommendations: cards });
	} catch (error) {
		console.error("AI recommend error:", error);
		return NextResponse.json({ error: "Failed to get recommendations" }, { status: 500 });
	}
}
