import { and, eq, gt, type InferInsertModel } from "drizzle-orm";
import { db } from "./client";
import { diaryEntries, listSnapshots, tvProgress } from "./schema";

type DiaryInsert = InferInsertModel<typeof diaryEntries>;
type TvProgressInsert = InferInsertModel<typeof tvProgress>;
type ListSnapshotInsert = InferInsertModel<typeof listSnapshots>;

export async function pushDiaryItems(items: DiaryInsert[]) {
	for (const item of items) {
		await db
			.insert(diaryEntries)
			.values(item)
			.onConflictDoUpdate({
				target: diaryEntries.id,
				set: { ...item },
			});
	}
}

export async function pullDiaryItems(userId: number, since: number) {
	return db
		.select()
		.from(diaryEntries)
		.where(and(eq(diaryEntries.userId, userId), gt(diaryEntries.updatedAt, since)))
		.all();
}

export async function pushTvProgressItems(items: TvProgressInsert[]) {
	for (const item of items) {
		await db
			.insert(tvProgress)
			.values(item)
			.onConflictDoUpdate({
				target: [tvProgress.userId, tvProgress.showId, tvProgress.season, tvProgress.episode],
				set: { ...item },
			});
	}
}

export async function pullTvProgressItems(userId: number, since: number) {
	return db
		.select()
		.from(tvProgress)
		.where(and(eq(tvProgress.userId, userId), gt(tvProgress.updatedAt, since)))
		.all();
}

export async function pushListSnapshotItems(items: ListSnapshotInsert[]) {
	for (const item of items) {
		await db
			.insert(listSnapshots)
			.values(item)
			.onConflictDoUpdate({
				target: [listSnapshots.userId, listSnapshots.listId],
				set: { ...item },
			});
	}
}

export async function pullListSnapshotItems(userId: number, since: number) {
	return db
		.select()
		.from(listSnapshots)
		.where(and(eq(listSnapshots.userId, userId), gt(listSnapshots.updatedAt, since)))
		.all();
}
