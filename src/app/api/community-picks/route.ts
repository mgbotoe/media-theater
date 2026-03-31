import { NextResponse } from "next/server";
import { getServerCommunityPicks } from "@/lib/community-picks-server";

export async function GET() {
	try {
		const cards = await getServerCommunityPicks();

		return NextResponse.json(
			{ cards },
			{ headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=600" } },
		);
	} catch {
		return NextResponse.json(
			{ cards: [] },
			{ headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30" } },
		);
	}
}
