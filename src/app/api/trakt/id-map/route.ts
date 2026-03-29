import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validateSyncRequest } from "@/lib/db/auth";
import { saveTraktIdMappings } from "@/lib/trakt-progress";

export async function POST(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { mappings } = (await request.json()) as {
		mappings: { tmdbId: number; traktId: number }[];
	};

	if (!Array.isArray(mappings) || mappings.length === 0) {
		return NextResponse.json({ saved: 0 });
	}

	await saveTraktIdMappings(mappings);
	return NextResponse.json({ saved: mappings.length });
}
