import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getCard } from "@/lib/db/vote-helpers";

interface RouteParams {
	params: Promise<{ id: string }>;
}

/** GET: Fetch a convince card (public) */
export async function GET(_request: NextRequest, { params }: RouteParams) {
	const { id } = await params;

	try {
		const card = await getCard(id);
		if (!card) {
			return NextResponse.json({ error: "Card not found" }, { status: 404 });
		}

		return NextResponse.json({ card });
	} catch (error) {
		console.error("Get card error:", error);
		return NextResponse.json({ error: "Failed to fetch card" }, { status: 500 });
	}
}
