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
	/** Entry origin: 'cinevault' (created in-app) or 'trakt' (imported from Trakt) */
	source: text("source").default("cinevault"),
	/** Timestamp when this entry was successfully pushed to Trakt. Null = not yet synced. */
	traktSyncedAt: integer("trakt_synced_at"),
});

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

export const aiCache = sqliteTable("ai_cache", {
	key: text("key").primaryKey(),
	data: text("data").notNull(),
	contentHash: text("content_hash").notNull(),
	cachedAt: integer("cached_at").notNull(),
});

export const tmdbTraktMap = sqliteTable("tmdb_trakt_map", {
	tmdbId: integer("tmdb_id").primaryKey(),
	traktId: integer("trakt_id").notNull(),
	updatedAt: integer("updated_at").notNull(),
});

export const dismissedShows = sqliteTable(
	"dismissed_shows",
	{
		userId: integer("user_id").notNull(),
		tmdbId: integer("tmdb_id").notNull(),
		dismissedAt: integer("dismissed_at").notNull(),
		updatedAt: integer("updated_at").notNull(),
		deletedAt: integer("deleted_at"),
	},
	(table) => [primaryKey({ columns: [table.userId, table.tmdbId] })],
);

export const traktShowProgress = sqliteTable(
	"trakt_show_progress",
	{
		userId: integer("user_id").notNull(),
		tmdbId: integer("tmdb_id").notNull(),
		progressData: text("progress_data").notNull(),
		remaining: integer("remaining").notNull(),
		showMeta: text("show_meta"),
		cachedAt: integer("cached_at").notNull(),
		updatedAt: integer("updated_at").notNull(),
	},
	(table) => [primaryKey({ columns: [table.userId, table.tmdbId] })],
);

export const traktWatchlist = sqliteTable(
	"trakt_watchlist",
	{
		userId: integer("user_id").notNull(),
		titleId: text("title_id").notNull(),
		title: text("title").notNull(),
		mediaType: text("media_type").notNull(),
		year: integer("year"),
		listedAt: text("listed_at").notNull(),
		updatedAt: integer("updated_at").notNull(),
		deletedAt: integer("deleted_at"),
	},
	(table) => [primaryKey({ columns: [table.userId, table.titleId] })],
);

export const traktCollection = sqliteTable(
	"trakt_collection",
	{
		userId: integer("user_id").notNull(),
		titleId: text("title_id").notNull(),
		title: text("title").notNull(),
		mediaType: text("media_type").notNull(),
		year: integer("year"),
		collectedAt: text("collected_at").notNull(),
		updatedAt: integer("updated_at").notNull(),
	},
	(table) => [primaryKey({ columns: [table.userId, table.titleId] })],
);

export const calendarEpisodes = sqliteTable(
	"calendar_episodes",
	{
		userId: integer("user_id").notNull(),
		showTmdbId: integer("show_tmdb_id").notNull(),
		showTitle: text("show_title").notNull(),
		posterPath: text("poster_path"),
		seasonNumber: integer("season_number").notNull(),
		episodeNumber: integer("episode_number").notNull(),
		episodeTitle: text("episode_title"),
		airsAt: text("airs_at").notNull(),
		runtime: integer("runtime"),
		cachedAt: integer("cached_at").notNull(),
	},
	(table) => [
		primaryKey({
			columns: [table.userId, table.showTmdbId, table.seasonNumber, table.episodeNumber],
		}),
	],
);

export const enrichmentCache = sqliteTable("enrichment_cache", {
	titleId: text("title_id").primaryKey(),
	imdbId: text("imdb_id"),
	runtime: integer("runtime"),
	genres: text("genres"),
	cast: text("cast"),
	voteAverage: integer("vote_average"),
	posterPath: text("poster_path"),
	backdropPath: text("backdrop_path"),
	directors: text("directors"),
	countries: text("countries"),
	cachedAt: integer("cached_at").notNull(),
	rdAvailable: integer("rd_available"),
	rdCheckedAt: integer("rd_checked_at"),
	mdblistData: text("mdblist_data"),
	mdblistCachedAt: integer("mdblist_cached_at"),
});
