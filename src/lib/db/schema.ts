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

// ── Vote Night ─────────────────────────────────────────────────────
export const voteSessions = sqliteTable("vote_sessions", {
	id: text("id").primaryKey(),
	userId: integer("user_id").notNull(),
	title: text("title").notNull(),
	theme: text("theme"),
	voteMode: text("vote_mode").notNull().default("single"),
	status: text("status").notNull().default("open"),
	winnerId: text("winner_id"),
	createdAt: integer("created_at").notNull(),
	closedAt: integer("closed_at"),
	updatedAt: integer("updated_at").notNull(),
});

export const convinceCards = sqliteTable("convince_cards", {
	id: text("id").primaryKey(),
	userId: integer("user_id").notNull(),
	titleId: text("title_id").notNull(),
	title: text("title").notNull(),
	year: integer("year"),
	mediaType: text("media_type").notNull(),
	posterPath: text("poster_path"),
	backdropPath: text("backdrop_path"),
	genres: text("genres"),
	score: integer("score"),
	episodeCount: integer("episode_count"),
	runtime: integer("runtime"),
	pitch: text("pitch").notNull(),
	vibeTags: text("vibe_tags"),
	sessionId: text("session_id"),
	createdAt: integer("created_at").notNull(),
});

export const voteEntries = sqliteTable(
	"vote_entries",
	{
		id: text("id").primaryKey(),
		sessionId: text("session_id").notNull(),
		cardId: text("card_id").notNull(),
		voterName: text("voter_name").notNull(),
		voterToken: text("voter_token").notNull(),
		rank: integer("rank"),
		createdAt: integer("created_at").notNull(),
	},
	(table) => [
		// UNIQUE(sessionId, cardId, voterToken) enforced at application level
		// since Drizzle SQLite doesn't expose uniqueIndex on multiple columns easily
	],
);

// ── Arc Tracker ────────────────────────────────────────────────────
export const showArcs = sqliteTable("show_arcs", {
	id: text("id").primaryKey(),
	tmdbId: integer("tmdb_id").notNull(),
	name: text("name").notNull(),
	startEpisode: integer("start_episode").notNull(),
	endEpisode: integer("end_episode").notNull(),
	description: text("description").notNull(),
	isFiller: integer("is_filler").notNull().default(0),
	sortOrder: integer("sort_order").notNull(),
	source: text("source").notNull().default("ai"),
	updatedAt: integer("updated_at").notNull(),
});

export const showArcsMeta = sqliteTable("show_arcs_meta", {
	tmdbId: integer("tmdb_id").primaryKey(),
	totalEpisodes: integer("total_episodes").notNull(),
	generatedAt: integer("generated_at").notNull(),
	userId: integer("user_id").notNull(),
});

// ── Anime ──────────────────────────────────────────────────────────
export const dubPreferences = sqliteTable(
	"dub_preferences",
	{
		userId: integer("user_id").notNull(),
		tmdbId: integer("tmdb_id").notNull(),
		mediaType: text("media_type").notNull(),
		watchDubbed: integer("watch_dubbed").notNull(),
		updatedAt: integer("updated_at").notNull(),
	},
	(table) => [primaryKey({ columns: [table.userId, table.tmdbId] })],
);

export const animeSeasonalCache = sqliteTable(
	"anime_seasonal_cache",
	{
		anilistId: integer("anilist_id").notNull(),
		malId: integer("mal_id"),
		tmdbId: integer("tmdb_id"),
		titleRomaji: text("title_romaji").notNull(),
		titleEnglish: text("title_english"),
		coverImage: text("cover_image"),
		format: text("format").notNull(),
		genres: text("genres"),
		averageScore: integer("average_score"),
		status: text("status").notNull(),
		season: text("season").notNull(),
		seasonYear: integer("season_year").notNull(),
		nextEpisode: integer("next_episode"),
		nextAiringAt: integer("next_airing_at"),
		airingDay: text("airing_day"),
		cachedAt: integer("cached_at").notNull(),
	},
	(table) => [primaryKey({ columns: [table.anilistId, table.season, table.seasonYear] })],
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
