import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAiRoulette } from "@/lib/ai";
import { validateAiRequest } from "@/lib/ai-guard";
import { lookupAiTitle } from "@/lib/enrich";

export async function POST(request: NextRequest) {
	const guardResponse = validateAiRequest(request);
	if (guardResponse) return guardResponse;

	try {
		const body = await request.json();
		const { genre, mood, type, dubOnly } = body as {
			genre?: string;
			mood?: string;
			type?: "movie" | "tv";
			dubOnly?: boolean;
		};

		const pick = await getAiRoulette({ genre, mood, type, dubOnly });
		if (!pick) {
			return NextResponse.json({ error: "AI couldn't pick a title" }, { status: 500 });
		}

		const lookup = await lookupAiTitle(pick.title, pick.year, pick.type);

		return NextResponse.json({
			pick: { ...pick, ...lookup },
		});
	} catch (error) {
		console.error("AI roulette error:", error);
		return NextResponse.json({ error: "Failed to get pick" }, { status: 500 });
	}
}
