import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getTraktAuthUrl } from "@/lib/trakt";

export async function GET(request: NextRequest) {
	try {
		const redirectUri = new URL("/api/trakt/callback", request.url).toString();
		const authUrl = getTraktAuthUrl(redirectUri);
		return NextResponse.json({ url: authUrl });
	} catch {
		return new NextResponse("Trakt not configured", { status: 503 });
	}
}
