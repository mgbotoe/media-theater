import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validateSyncRequest } from "@/lib/db/auth";
import {
	closeSession,
	getSession,
	getSessionCards,
	getSessionTallies,
} from "@/lib/db/vote-helpers";

interface RouteParams {
	params: Promise<{ id: string }>;
}

/** GET: Fetch session + cards + tallies (public — no auth required) */
export async function GET(_request: NextRequest, { params }: RouteParams) {
	const { id } = await params;

	try {
		const session = await getSession(id);
		if (!session) {
			return NextResponse.json({ error: "Session not found" }, { status: 404 });
		}

		const [cards, tallies] = await Promise.all([getSessionCards(id), getSessionTallies(id)]);

		return NextResponse.json({ session, cards, tallies });
	} catch (error) {
		console.error("Get session error:", error);
		return NextResponse.json({ error: "Failed to fetch session" }, { status: 500 });
	}
}

/** PATCH: Close voting / set winner (host only) */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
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
			return NextResponse.json({ error: "Only the host can close this session" }, { status: 403 });
		}

		const body = (await request.json()) as { winnerId?: string };
		await closeSession(id, body.winnerId ?? null);

		return NextResponse.json({ success: true });
	} catch (error) {
		console.error("Close session error:", error);
		return NextResponse.json({ error: "Failed to close session" }, { status: 500 });
	}
}
