import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAiSummary } from "@/lib/ai";
import { validateAiRequest } from "@/lib/ai-guard";

export async function POST(request: NextRequest) {
	const guardResponse = validateAiRequest(request);
	if (guardResponse) return guardResponse;

	try {
		const body = await request.json();
		const { title, year, overview, genres } = body as {
			title: string;
			year: number | null;
			overview: string;
			genres: string[];
		};

		if (!title) {
			return NextResponse.json({ error: "Title is required" }, { status: 400 });
		}

		const summary = await getAiSummary(title, year, overview, genres);
		if (!summary) {
			return NextResponse.json({ error: "Failed to generate summary" }, { status: 500 });
		}

		return NextResponse.json({ summary });
	} catch (error) {
		console.error("AI summary error:", error);
		return NextResponse.json({ error: "Failed to generate summary" }, { status: 500 });
	}
}
