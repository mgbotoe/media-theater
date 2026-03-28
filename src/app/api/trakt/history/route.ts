import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getTraktHistory } from "@/lib/trakt";

export async function POST(request: NextRequest) {
	try {
		const body = await request.json();
		const { accessToken, page = 1, startAt } = body;

		if (!accessToken) {
			return NextResponse.json({ error: "No access token" }, { status: 400 });
		}

		const limit = body.limit ?? 500;
		const { items, totalPages } = await getTraktHistory(
			accessToken,
			page,
			limit,
			startAt as string | undefined,
		);
		return NextResponse.json({ items, totalPages, page });
	} catch (error) {
		console.error("Trakt history fetch error:", error);
		return NextResponse.json({ error: "Failed to fetch history" }, { status: 500 });
	}
}
