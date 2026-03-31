import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validateSyncRequest } from "@/lib/db/auth";
import { createSession, listUserSessions } from "@/lib/db/vote-helpers";

/** POST: Create a new vote session */
export async function POST(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		const body = (await request.json()) as {
			title?: string;
			theme?: string;
			voteMode?: "single" | "ranked";
		};

		if (!body.title?.trim()) {
			return NextResponse.json({ error: "Title is required" }, { status: 400 });
		}

		const session = await createSession(
			auth.userId,
			body.title.trim(),
			body.theme?.trim() ?? null,
			body.voteMode ?? "single",
		);

		return NextResponse.json({ session });
	} catch (error) {
		console.error("Create session error:", error);
		return NextResponse.json({ error: "Failed to create session" }, { status: 500 });
	}
}

/** GET: List user's past sessions */
export async function GET(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		const sessions = await listUserSessions(auth.userId);
		return NextResponse.json({ sessions });
	} catch (error) {
		console.error("List sessions error:", error);
		return NextResponse.json({ error: "Failed to list sessions" }, { status: 500 });
	}
}
