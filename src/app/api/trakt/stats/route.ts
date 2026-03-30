import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validateSyncRequest } from "@/lib/db/auth";
import { getTraktUserStats } from "@/lib/trakt";

export async function GET(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		const stats = await getTraktUserStats(auth.accessToken);
		return NextResponse.json({
			stats,
			...(auth.newToken ? { newToken: auth.newToken } : {}),
		});
	} catch (error) {
		const message = error instanceof Error ? error.message : "Failed to fetch stats";
		return NextResponse.json({ error: message }, { status: 502 });
	}
}
