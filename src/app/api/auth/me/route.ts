import { eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { traktUsers } from "@/lib/db/schema";
import { refreshTraktToken } from "@/lib/trakt";

export async function GET(request: NextRequest) {
	const authHeader = request.headers.get("Authorization");
	if (!authHeader?.startsWith("Bearer ")) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const accessToken = authHeader.slice(7);

	const user = await db
		.select()
		.from(traktUsers)
		.where(eq(traktUsers.accessToken, accessToken))
		.get();

	if (!user) {
		return NextResponse.json({ error: "User not found" }, { status: 401 });
	}

	const now = Math.floor(Date.now() / 1000);
	if (user.tokenExpiresAt < now) {
		try {
			const redirectUri = new URL("/api/trakt/callback", request.url).toString();
			const newToken = await refreshTraktToken(user.refreshToken, redirectUri);
			const newExpiresAt = newToken.created_at + newToken.expires_in;

			await db
				.update(traktUsers)
				.set({
					accessToken: newToken.access_token,
					refreshToken: newToken.refresh_token,
					tokenExpiresAt: newExpiresAt,
				})
				.where(eq(traktUsers.id, user.id));

			return NextResponse.json({
				userId: user.id,
				username: user.username,
				newToken: newToken.access_token,
			});
		} catch {
			return NextResponse.json({ error: "Token refresh failed" }, { status: 401 });
		}
	}

	return NextResponse.json({
		userId: user.id,
		username: user.username,
	});
}
