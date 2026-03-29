import { and, count, eq, gt, type InferInsertModel, inArray, isNull } from "drizzle-orm";
import { db } from "./client";
import {
	diaryEntries,
	dismissedShows,
	listSnapshots,
	traktShowProgress,
	tvProgress,
} from "./schema";

type DiaryInsert = InferInsertModel<typeof diaryEntries>;
type TvProgressInsert = InferInsertModel<typeof tvProgress>;
type ListSnapshotInsert = InferInsertModel<typeof listSnapshots>;

const BATCH_SIZE = 100;

export async function pushDiaryItems(items: DiaryInsert[]) {
	// Check which IDs already exist to distinguish inserts from updates
	const existingIds = new Set<string>();
	for (let i = 0; i < items.length; i += BATCH_SIZE) {
		const chunk = items.slice(i, i + BATCH_SIZE);
		const ids = chunk.map((item) => item.id);
		const rows = await db
			.select({ id: diaryEntries.id })
			.from(diaryEntries)
			.where(inArray(diaryEntries.id, ids))
			.all();
		for (const row of rows) existingIds.add(row.id);
	}

	let inserted = 0;
	let updated = 0;
	for (let i = 0; i < items.length; i += BATCH_SIZE) {
		const chunk = items.slice(i, i + BATCH_SIZE);
		await Promise.all(
			chunk.map((item) =>
				db
					.insert(diaryEntries)
					.values(item)
					.onConflictDoUpdate({
						target: diaryEntries.id,
						set: { ...item },
					}),
			),
		);
		for (const item of chunk) {
			if (existingIds.has(item.id)) {
				updated++;
			} else {
				inserted++;
			}
		}
	}
	return { inserted, updated, total: items.length };
}

export async function pullDiaryItems(userId: number, since: number) {
	return db
		.select()
		.from(diaryEntries)
		.where(and(eq(diaryEntries.userId, userId), gt(diaryEntries.updatedAt, since)))
		.all();
}

export async function countDiaryItems(userId: number) {
	const [result] = await db
		.select({ count: count() })
		.from(diaryEntries)
		.where(and(eq(diaryEntries.userId, userId), isNull(diaryEntries.deletedAt)));
	return result?.count ?? 0;
}

export async function getDistinctTvShowIds(userId: number): Promise<string[]> {
	const rows = await db
		.selectDistinct({ titleId: diaryEntries.titleId })
		.from(diaryEntries)
		.where(
			and(
				eq(diaryEntries.userId, userId),
				eq(diaryEntries.mediaType, "tv"),
				isNull(diaryEntries.deletedAt),
			),
		)
		.all();
	return rows.map((r) => r.titleId);
}

export async function pushTvProgressItems(items: TvProgressInsert[]) {
	for (let i = 0; i < items.length; i += BATCH_SIZE) {
		const chunk = items.slice(i, i + BATCH_SIZE);
		await Promise.all(
			chunk.map((item) =>
				db
					.insert(tvProgress)
					.values(item)
					.onConflictDoUpdate({
						target: [tvProgress.userId, tvProgress.showId, tvProgress.season, tvProgress.episode],
						set: { ...item },
					}),
			),
		);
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

type DismissedInsert = InferInsertModel<typeof dismissedShows>;

export async function pushDismissedShows(items: DismissedInsert[]) {
	for (const item of items) {
		await db
			.insert(dismissedShows)
			.values(item)
			.onConflictDoUpdate({
				target: [dismissedShows.userId, dismissedShows.tmdbId],
				set: { ...item },
			});
	}
}

export async function pullDismissedShows(userId: number, since: number) {
	return db
		.select()
		.from(dismissedShows)
		.where(and(eq(dismissedShows.userId, userId), gt(dismissedShows.updatedAt, since)))
		.all();
}

export async function getActiveDismissedIds(userId: number): Promise<number[]> {
	const rows = await db
		.select({ tmdbId: dismissedShows.tmdbId })
		.from(dismissedShows)
		.where(and(eq(dismissedShows.userId, userId), isNull(dismissedShows.deletedAt)))
		.all();
	return rows.map((r) => r.tmdbId);
}

// ── Trakt Show Progress ──

type TraktProgressInsert = InferInsertModel<typeof traktShowProgress>;

export async function pushTraktProgressItems(items: TraktProgressInsert[]) {
	for (let i = 0; i < items.length; i += BATCH_SIZE) {
		const chunk = items.slice(i, i + BATCH_SIZE);
		await Promise.all(
			chunk.map((item) =>
				db
					.insert(traktShowProgress)
					.values(item)
					.onConflictDoUpdate({
						target: [traktShowProgress.userId, traktShowProgress.tmdbId],
						set: { ...item },
					}),
			),
		);
	}
}

export async function pullAllTraktProgress(userId: number) {
	return db.select().from(traktShowProgress).where(eq(traktShowProgress.userId, userId)).all();
}

// ── Lightweight diary IDs ──

export async function pullDiaryIds(userId: number) {
	return db
		.select({
			id: diaryEntries.id,
			titleId: diaryEntries.titleId,
			mediaType: diaryEntries.mediaType,
		})
		.from(diaryEntries)
		.where(and(eq(diaryEntries.userId, userId), isNull(diaryEntries.deletedAt)))
		.all();
}
