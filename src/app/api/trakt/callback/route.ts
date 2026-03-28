import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { exchangeTraktCode } from "@/lib/trakt";

export async function GET(request: NextRequest) {
	const code = request.nextUrl.searchParams.get("code");

	if (!code) {
		return NextResponse.redirect(new URL("/settings?error=no_code", request.url));
	}

	try {
		const redirectUri = "http://localhost:3000/api/trakt/callback";
		console.log("Trakt callback received, code:", code.slice(0, 8) + "...", "redirectUri:", redirectUri);
		const token = await exchangeTraktCode(code, redirectUri);

		// Pass token as query param — client will save to localStorage and clear the URL
		const settingsUrl = new URL("/settings", request.url);
		settingsUrl.searchParams.set("trakt_token", JSON.stringify(token));
		return NextResponse.redirect(settingsUrl);
	} catch (error) {
		console.error("Trakt OAuth error:", error);
		return NextResponse.redirect(new URL("/settings?error=auth_failed", request.url));
	}
}
