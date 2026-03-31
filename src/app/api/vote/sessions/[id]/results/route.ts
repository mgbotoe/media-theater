import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getSession, getSessionTallies } from "@/lib/db/vote-helpers";

interface RouteParams {
	params: Promise<{ id: string }>;
}

/** GET: Poll results (public) */
export async function GET(_request: NextRequest, { params }: RouteParams) {
	const { id } = await params;

	try {
		const session = await getSession(id);
		if (!session) {
			return NextResponse.json({ error: "Session not found" }, { status: 404 });
		}

		const tallies = await getSessionTallies(id);

		return NextResponse.json({
			status: session.status,
			winnerId: session.winnerId,
			tallies,
		});
	} catch (error) {
		console.error("Results error:", error);
		return NextResponse.json({ error: "Failed to fetch results" }, { status: 500 });
	}
}
