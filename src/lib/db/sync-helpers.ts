import { and, eq, gt, type InferInsertModel } from "drizzle-orm";
import { db } from "./client";
import { diaryEntries, favorites, listSnapshots, tvProgress } from "./schema";

type DiaryInsert = InferInsertModel<typeof diaryEntries>;
type FavoriteInsert = InferInsertModel<typeof favorites>;
type TvProgressInsert = InferInsertModel<typeof tvProgress>;
type ListSnapshotInsert = InferInsertModel<typeof listSnapshots>;

export async function pushDiaryItems(items: DiaryInsert[]) {
	for (const item of items) {
		const existing = await db
			.select({ updatedAt: diaryEntries.updatedAt })
			.from(diaryEntries)
			.where(eq(diaryEntries.id, item.id))
			.get();

		if (!existing || item.updatedAt > existing.updatedAt) {
			await db
				.insert(diaryEntries)
				.values(item)
				.onConflictDoUpdate({
					target: diaryEntries.id,
					set: { ...item },
				});
		}
	}
}

export async function pullDiaryItems(userId: number, since: number) {
	return db
		.select()
		.from(diaryEntries)
		.where(and(eq(diaryEntries.userId, userId), gt(diaryEntries.updatedAt, since)))
		.all();
}

export async function pushFavoriteItems(items: FavoriteInsert[]) {
	for (const item of items) {
		const existing = await db
			.select({ updatedAt: favorites.updatedAt })
			.from(favorites)
			.where(and(eq(favorites.userId, item.userId), eq(favorites.titleId, item.titleId)))
			.get();

		if (!existing || item.updatedAt > existing.updatedAt) {
			await db
				.insert(favorites)
				.values(item)
				.onConflictDoUpdate({
					target: [favorites.userId, favorites.titleId],
					set: { ...item },
				});
		}
	}
}

export async function pullFavoriteItems(userId: number, since: number) {
	return db
		.select()
		.from(favorites)
		.where(and(eq(favorites.userId, userId), gt(favorites.updatedAt, since)))
		.all();
}

export async function pushTvProgressItems(items: TvProgressInsert[]) {
	for (const item of items) {
		const existing = await db
			.select({ updatedAt: tvProgress.updatedAt })
			.from(tvProgress)
			.where(
				and(
					eq(tvProgress.userId, item.userId),
					eq(tvProgress.showId, item.showId),
					eq(tvProgress.season, item.season),
					eq(tvProgress.episode, item.episode),
				),
			)
			.get();

		if (!existing || item.updatedAt > existing.updatedAt) {
			await db
				.insert(tvProgress)
				.values(item)
				.onConflictDoUpdate({
					target: [tvProgress.userId, tvProgress.showId, tvProgress.season, tvProgress.episode],
					set: { ...item },
				});
		}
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
		const existing = await db
			.select({ updatedAt: listSnapshots.updatedAt })
			.from(listSnapshots)
			.where(and(eq(listSnapshots.userId, item.userId), eq(listSnapshots.listId, item.listId)))
			.get();

		if (!existing || item.updatedAt > existing.updatedAt) {
			await db
				.insert(listSnapshots)
				.values(item)
				.onConflictDoUpdate({
					target: [listSnapshots.userId, listSnapshots.listId],
					set: { ...item },
				});
		}
	}
}

export async function pullListSnapshotItems(userId: number, since: number) {
	return db
		.select()
		.from(listSnapshots)
		.where(and(eq(listSnapshots.userId, userId), gt(listSnapshots.updatedAt, since)))
		.all();
}
