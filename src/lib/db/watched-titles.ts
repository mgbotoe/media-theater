import { eq } from "drizzle-orm";
import { db } from "./client";
import { diaryEntries } from "./schema";

export async function getWatchedTitleIds(userId: number): Promise<Set<string>> {
	const rows = await db
		.select({ titleId: diaryEntries.titleId })
		.from(diaryEntries)
		.where(eq(diaryEntries.userId, userId))
		.all();

	return new Set(rows.map((r) => r.titleId));
}
