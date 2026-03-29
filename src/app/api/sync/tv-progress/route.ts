import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validatePublicRead, validateSyncRequest } from "@/lib/db/auth";
import { pullTvProgressItems, pushTvProgressItems } from "@/lib/db/sync-helpers";

export async function POST(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { items } = (await request.json()) as {
		items: Parameters<typeof pushTvProgressItems>[0];
	};
	await pushTvProgressItems(items.map((item) => ({ ...item, userId: auth.userId })));
	return NextResponse.json({ pushed: items.length });
}

export async function GET(request: NextRequest) {
	const auth = await validatePublicRead(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const since = Number(request.nextUrl.searchParams.get("since") ?? "0");
	const items = await pullTvProgressItems(auth.userId, since);
	return NextResponse.json({ items });
}
