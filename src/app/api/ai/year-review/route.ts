import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAiYearReview } from "@/lib/ai";
import { validateAiRequest } from "@/lib/ai-guard";

export async function POST(request: NextRequest) {
	const guardResult = validateAiRequest(request);
	if (guardResult) return guardResult;

	try {
		const body = await request.json();
		const { totalWatched, movies, tvShows, topGenres, topRated, avgRating } = body;

		if (!totalWatched || totalWatched < 5) {
			return NextResponse.json(
				{ error: "Need at least 5 diary entries for a year review" },
				{ status: 400 },
			);
		}

		const review = await getAiYearReview({
			totalWatched,
			movies,
			tvShows,
			topGenres: topGenres || [],
			topRated: topRated || [],
			avgRating: avgRating || "mixed",
		});

		if (!review) {
			return NextResponse.json({ error: "Failed to generate review" }, { status: 500 });
		}

		return NextResponse.json(review);
	} catch {
		return NextResponse.json({ error: "Failed to generate review" }, { status: 500 });
	}
}
