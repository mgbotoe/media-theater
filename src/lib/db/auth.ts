import { eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { db } from "./client";
import { traktUsers } from "./schema";

export async function validateSyncRequest(
	request: NextRequest,
): Promise<{ userId: number } | null> {
	const authHeader = request.headers.get("Authorization");
	if (!authHeader?.startsWith("Bearer ")) return null;

	const accessToken = authHeader.slice(7);
	const user = await db
		.select({ id: traktUsers.id })
		.from(traktUsers)
		.where(eq(traktUsers.accessToken, accessToken))
		.get();

	return user ? { userId: user.id } : null;
}
