import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const traktUsers = sqliteTable("trakt_users", {
	id: integer("id").primaryKey(),
	username: text("username").notNull(),
	accessToken: text("access_token").notNull(),
	refreshToken: text("refresh_token").notNull(),
	tokenExpiresAt: integer("token_expires_at").notNull(),
});

export const diaryEntries = sqliteTable("diary_entries", {
	id: text("id").primaryKey(),
	userId: integer("user_id").notNull(),
	titleId: text("title_id").notNull(),
	title: text("title").notNull(),
	posterPath: text("poster_path"),
	mediaType: text("media_type").notNull(),
	year: integer("year"),
	watchedAt: text("watched_at").notNull(),
	rating: text("rating"),
	notes: text("notes"),
	updatedAt: integer("updated_at").notNull(),
	deletedAt: integer("deleted_at"),
});

export const favorites = sqliteTable(
	"favorites",
	{
		userId: integer("user_id").notNull(),
		titleId: text("title_id").notNull(),
		title: text("title").notNull(),
		posterPath: text("poster_path"),
		mediaType: text("media_type").notNull(),
		score: integer("score"),
		genres: text("genres"),
		favoritedAt: text("favorited_at").notNull(),
		updatedAt: integer("updated_at").notNull(),
		deletedAt: integer("deleted_at"),
	},
	(table) => [primaryKey({ columns: [table.userId, table.titleId] })],
);

export const tvProgress = sqliteTable(
	"tv_progress",
	{
		userId: integer("user_id").notNull(),
		showId: text("show_id").notNull(),
		season: integer("season").notNull(),
		episode: integer("episode").notNull(),
		watchedAt: text("watched_at").notNull(),
		updatedAt: integer("updated_at").notNull(),
		deletedAt: integer("deleted_at"),
	},
	(table) => [
		primaryKey({
			columns: [table.userId, table.showId, table.season, table.episode],
		}),
	],
);

export const listSnapshots = sqliteTable(
	"list_snapshots",
	{
		userId: integer("user_id").notNull(),
		listId: text("list_id").notNull(),
		titleIds: text("title_ids").notNull(),
		snapshotAt: text("snapshot_at").notNull(),
		updatedAt: integer("updated_at").notNull(),
	},
	(table) => [primaryKey({ columns: [table.userId, table.listId] })],
);

export const enrichmentCache = sqliteTable("enrichment_cache", {
	titleId: text("title_id").primaryKey(),
	imdbId: text("imdb_id"),
	runtime: integer("runtime"),
	genres: text("genres"),
	cast: text("cast"),
	voteAverage: integer("vote_average"),
	cachedAt: integer("cached_at").notNull(),
	rdAvailable: integer("rd_available"),
	rdCheckedAt: integer("rd_checked_at"),
});
