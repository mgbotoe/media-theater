import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { exchangeTraktCode } from "@/lib/trakt";

export async function GET(request: NextRequest) {
	const code = request.nextUrl.searchParams.get("code");

	if (!code) {
		return NextResponse.redirect(new URL("/settings?error=no_code", request.url));
	}

	try {
		const redirectUri = `${request.nextUrl.origin}/api/trakt/callback`;
		const token = await exchangeTraktCode(code, redirectUri);

		// Redirect to settings with token in hash (client-side only, not logged server-side)
		const settingsUrl = new URL("/settings", request.url);
		settingsUrl.hash = `trakt_token=${encodeURIComponent(JSON.stringify(token))}`;
		return NextResponse.redirect(settingsUrl);
	} catch (error) {
		console.error("Trakt OAuth error:", error);
		return NextResponse.redirect(new URL("/settings?error=auth_failed", request.url));
	}
}
