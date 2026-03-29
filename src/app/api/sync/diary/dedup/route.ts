import { and, eq, inArray, isNull } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validateSyncRequest } from "@/lib/db/auth";
import { db } from "@/lib/db/client";
import { diaryEntries } from "@/lib/db/schema";

/**
 * GET  — Dry run: count duplicates and show samples
 * POST — Execute dedup: keep oldest entry per (userId, titleId, watchedAt), delete the rest
 */

async function findDuplicateIds(userId: number): Promise<{
	totalEntries: number;
	uniqueEntries: number;
	duplicateCount: number;
	idsToDelete: string[];
}> {
	// Get all active entries for this user
	const allEntries = await db
		.select({
			id: diaryEntries.id,
			titleId: diaryEntries.titleId,
			watchedAt: diaryEntries.watchedAt,
			updatedAt: diaryEntries.updatedAt,
		})
		.from(diaryEntries)
		.where(and(eq(diaryEntries.userId, userId), isNull(diaryEntries.deletedAt)))
		.all();

	// Group by titleId + watchedAt — keep the one with lowest updatedAt (first imported)
	const groups = new Map<string, typeof allEntries>();
	for (const entry of allEntries) {
		const key = `${entry.titleId}::${entry.watchedAt}`;
		const group = groups.get(key);
		if (group) {
			group.push(entry);
		} else {
			groups.set(key, [entry]);
		}
	}

	const idsToDelete: string[] = [];
	for (const group of groups.values()) {
		if (group.length <= 1) continue;
		// Sort by updatedAt ascending — keep the first (oldest)
		group.sort((a, b) => a.updatedAt - b.updatedAt);
		for (let i = 1; i < group.length; i++) {
			idsToDelete.push(group[i].id);
		}
	}

	return {
		totalEntries: allEntries.length,
		uniqueEntries: allEntries.length - idsToDelete.length,
		duplicateCount: idsToDelete.length,
		idsToDelete,
	};
}

export async function GET(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const result = await findDuplicateIds(auth.userId);

	return NextResponse.json({
		dryRun: true,
		totalEntries: result.totalEntries,
		uniqueEntries: result.uniqueEntries,
		duplicateCount: result.duplicateCount,
		sampleDuplicateIds: result.idsToDelete.slice(0, 10),
	});
}

export async function POST(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const body = (await request.json()) as { confirm?: boolean };
	if (!body.confirm) {
		return NextResponse.json({ error: "Must send { confirm: true }" }, { status: 400 });
	}

	const result = await findDuplicateIds(auth.userId);

	if (result.idsToDelete.length === 0) {
		return NextResponse.json({ deleted: 0, message: "No duplicates found" });
	}

	// Delete in batches of 100
	let deleted = 0;
	for (let i = 0; i < result.idsToDelete.length; i += 100) {
		const batch = result.idsToDelete.slice(i, i + 100);
		await db.delete(diaryEntries).where(inArray(diaryEntries.id, batch));
		deleted += batch.length;
	}

	return NextResponse.json({
		deleted,
		remaining: result.uniqueEntries,
		message: `Deleted ${deleted} duplicate entries. ${result.uniqueEntries} unique entries remain.`,
	});
}
