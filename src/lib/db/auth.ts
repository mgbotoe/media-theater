import { eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { refreshTraktToken } from "@/lib/trakt";
import { db } from "./client";
import { traktUsers } from "./schema";

/** For GET requests without auth, fall back to the public demo user */
export function getPublicUserId(): number | null {
	const id = process.env.PUBLIC_USER_ID;
	return id ? Number(id) : null;
}

/** Validate auth for read-only public access (GET routes) */
export async function validatePublicRead(request: NextRequest): Promise<{
	userId: number;
	accessToken: string | null;
	isPublic: boolean;
	newToken?: string;
} | null> {
	// Try authenticated first
	const auth = await validateSyncRequest(request);
	if (auth) return { ...auth, isPublic: false };

	// Fall back to public user for GET requests only
	if (request.method === "GET") {
		const publicId = getPublicUserId();
		if (publicId) return { userId: publicId, accessToken: null, isPublic: true };
	}

	return null;
}

export async function validateSyncRequest(
	request: NextRequest,
): Promise<{ userId: number; accessToken: string; newToken?: string } | null> {
	const authHeader = request.headers.get("Authorization");
	if (!authHeader?.startsWith("Bearer ")) return null;

	const accessToken = authHeader.slice(7);
	let user = await db
		.select({
			id: traktUsers.id,
			accessToken: traktUsers.accessToken,
			refreshToken: traktUsers.refreshToken,
			tokenExpiresAt: traktUsers.tokenExpiresAt,
		})
		.from(traktUsers)
		.where(eq(traktUsers.accessToken, accessToken))
		.get();

	// Token mismatch recovery: if the server refreshed the token but the client
	// still has the old one, look up by the single user in the DB.
	// This prevents permanent 401 lockouts after server-side token rotation.
	// Safety: only applies to single-user deployments, and we verify the sent token
	// looks like a real Trakt token (64-char hex) to avoid accepting garbage.
	if (!user) {
		const looksLikeTraktToken = /^[a-f0-9]{64}$/i.test(accessToken);
		if (!looksLikeTraktToken) return null;

		const allUsers = await db
			.select({
				id: traktUsers.id,
				accessToken: traktUsers.accessToken,
				refreshToken: traktUsers.refreshToken,
				tokenExpiresAt: traktUsers.tokenExpiresAt,
			})
			.from(traktUsers);
		if (allUsers.length !== 1) return null;

		user = allUsers[0];
		// Return the current valid token so the client can update localStorage
		return {
			userId: user.id,
			accessToken: user.accessToken,
			newToken: user.accessToken,
		};
	}

	// Check if token is expired and refresh if needed
	const now = Math.floor(Date.now() / 1000);
	if (user.tokenExpiresAt < now) {
		// Derive redirect URI from request for production compatibility
		const redirectUri = new URL("/api/trakt/callback", request.url).toString();

		try {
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

			return {
				userId: user.id,
				accessToken: newToken.access_token,
				newToken: newToken.access_token,
			};
		} catch {
			// Refresh failed — check if a concurrent request already refreshed
			const freshUser = await db
				.select({
					id: traktUsers.id,
					accessToken: traktUsers.accessToken,
					tokenExpiresAt: traktUsers.tokenExpiresAt,
				})
				.from(traktUsers)
				.where(eq(traktUsers.id, user.id))
				.get();

			if (freshUser && freshUser.tokenExpiresAt >= now) {
				return {
					userId: freshUser.id,
					accessToken: freshUser.accessToken,
					newToken: freshUser.accessToken,
				};
			}

			return null; // Refresh truly failed
		}
	}

	return { userId: user.id, accessToken };
}
