import { eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { traktUsers } from "@/lib/db/schema";
import { exchangeTraktCode, getTraktUserProfile } from "@/lib/trakt";

export async function GET(request: NextRequest) {
	const code = request.nextUrl.searchParams.get("code");

	if (!code) {
		return NextResponse.redirect(new URL("/settings?error=no_code", request.url));
	}

	try {
		const redirectUri = "http://localhost:3000/api/trakt/callback";
		console.log(
			"Trakt callback received, code:",
			code.slice(0, 8) + "...",
			"redirectUri:",
			redirectUri,
		);
		const token = await exchangeTraktCode(code, redirectUri);
		const profile = await getTraktUserProfile(token.access_token);

		const expiresAt = token.created_at + token.expires_in;

		const existing = await db.select().from(traktUsers).where(eq(traktUsers.id, profile.id)).get();

		if (existing) {
			await db
				.update(traktUsers)
				.set({
					username: profile.username,
					accessToken: token.access_token,
					refreshToken: token.refresh_token,
					tokenExpiresAt: expiresAt,
				})
				.where(eq(traktUsers.id, profile.id));
		} else {
			await db.insert(traktUsers).values({
				id: profile.id,
				username: profile.username,
				accessToken: token.access_token,
				refreshToken: token.refresh_token,
				tokenExpiresAt: expiresAt,
			});
		}

		const settingsUrl = new URL("/settings", request.url);
		settingsUrl.searchParams.set("trakt_token", JSON.stringify(token));
		settingsUrl.searchParams.set(
			"trakt_user",
			JSON.stringify({ id: profile.id, username: profile.username }),
		);
		return NextResponse.redirect(settingsUrl);
	} catch (error) {
		console.error("Trakt OAuth error:", error);
		return NextResponse.redirect(new URL("/settings?error=auth_failed", request.url));
	}
}
