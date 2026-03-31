import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { castVote, getSession } from "@/lib/db/vote-helpers";

interface RouteParams {
	params: Promise<{ id: string }>;
}

/** POST: Cast a vote (public — no auth, uses voterToken for dedup) */
export async function POST(request: NextRequest, { params }: RouteParams) {
	const { id } = await params;

	try {
		const session = await getSession(id);
		if (!session) {
			return NextResponse.json({ error: "Session not found" }, { status: 404 });
		}
		if (session.status !== "open") {
			return NextResponse.json({ error: "Voting is closed" }, { status: 400 });
		}

		const body = (await request.json()) as {
			cardId?: string;
			voterName?: string;
			voterToken?: string;
			rank?: number;
		};

		if (!body.cardId || !body.voterName?.trim() || !body.voterToken) {
			return NextResponse.json(
				{ error: "cardId, voterName, and voterToken are required" },
				{ status: 400 },
			);
		}

		const result = await castVote(
			id,
			body.cardId,
			body.voterName.trim(),
			body.voterToken,
			body.rank ?? null,
		);

		if (result.duplicate) {
			return NextResponse.json({ error: "You already voted for this title" }, { status: 409 });
		}

		return NextResponse.json({ success: true });
	} catch (error) {
		console.error("Vote error:", error);
		return NextResponse.json({ error: "Failed to cast vote" }, { status: 500 });
	}
}
