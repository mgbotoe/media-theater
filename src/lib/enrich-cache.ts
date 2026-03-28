import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { enrichmentCache } from "@/lib/db/schema";
import type { MdblistMediaInfo } from "@/types/mdblist";

const MDBLIST_TTL = 24 * 60 * 60 * 1000; // 24 hours
const MDBLIST_EMPTY_TTL = 2 * 60 * 60 * 1000; // 2 hours for empty ratings

/** Read MDBList data from DB cache. Returns null on miss or expired TTL. */
export async function getCachedMdblist(titleId: string): Promise<MdblistMediaInfo | null> {
	try {
		const row = await db
			.select()
			.from(enrichmentCache)
			.where(eq(enrichmentCache.titleId, titleId))
			.get();

		if (!row?.mdblistCachedAt || !row.mdblistData) return null;

		const parsed: unknown = JSON.parse(row.mdblistData);
		if (
			!parsed ||
			typeof parsed !== "object" ||
			!Array.isArray((parsed as MdblistMediaInfo).ratings)
		) {
			return null;
		}

		const data = parsed as MdblistMediaInfo;
		const ttl = data.ratings.length === 0 ? MDBLIST_EMPTY_TTL : MDBLIST_TTL;
		if (Date.now() - row.mdblistCachedAt > ttl) return null;

		return data;
	} catch {
		return null;
	}
}

/** Write MDBList data to DB cache. Fire-and-forget — does not touch TMDB fields. */
export function cacheMdblist(titleId: string, data: MdblistMediaInfo): void {
	const values = {
		mdblistData: JSON.stringify(data),
		mdblistCachedAt: Date.now(),
	};
	db.insert(enrichmentCache)
		.values({ titleId, cachedAt: 0, ...values })
		.onConflictDoUpdate({ target: enrichmentCache.titleId, set: values })
		.catch((err: unknown) => console.error("MDBList cache write failed:", err));
}
