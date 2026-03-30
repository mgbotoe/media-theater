import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validateSyncRequest } from "@/lib/db/auth";
import { getTraktLastActivities } from "@/lib/trakt";

export async function GET(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		const activities = await getTraktLastActivities(auth.accessToken);
		return NextResponse.json({
			activities,
			...(auth.newToken ? { newToken: auth.newToken } : {}),
		});
	} catch (error) {
		const message = error instanceof Error ? error.message : "Failed to fetch activities";
		return NextResponse.json({ error: message }, { status: 502 });
	}
}
