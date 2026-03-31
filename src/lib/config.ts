// ── AI ──────────────────────────────────────────────────────────────
export const AI_MODEL = process.env.AI_MODEL ?? "claude-sonnet-4-20250514";
export const AI_RATE_LIMIT_PER_MINUTE = Number(process.env.AI_RATE_LIMIT ?? 10);

// ── Cache TTLs (seconds) ────────────────────────────────────────────
/** Default revalidation for TMDB API responses */
export const CACHE_TMDB_DEFAULT = 3600; // 1 hour
/** Long-lived cache for rarely-changing data (watch providers, images) */
export const CACHE_TMDB_LONG = 86400; // 24 hours
/** Homepage revalidation */
export const CACHE_HOMEPAGE = 900; // 15 minutes
/** Platform browse pages */
export const CACHE_PLATFORMS = 900; // 15 minutes
/** Community picks list cache */
export const CACHE_COMMUNITY_PICKS = 3600; // 1 hour
/** MDBList API responses */
export const CACHE_MDBLIST = 3600; // 1 hour
/** Trakt API responses (public endpoints) */
export const CACHE_TRAKT = 3600; // 1 hour
/** Trakt authenticated user data (calendar, stats, etc.) */
export const CACHE_TRAKT_USER = 900; // 15 minutes
/** Integration health check cache */
export const CACHE_HEALTH_CHECK_MS = 5 * 60 * 1000; // 5 minutes

// ── Real-Debrid / Torrentio ─────────────────────────────────────────
export const TORRENTIO_BASE_URL = process.env.TORRENTIO_URL ?? "https://torrentio.strem.fun";
/** How long to cache a positive RD availability result */
export const RD_AVAILABLE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
/** How long to cache a negative RD availability result */
export const RD_UNAVAILABLE_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours

// ── API Timeouts (ms) ───────────────────────────────────────────────
export const TMDB_TIMEOUT_MS = 10_000;
export const TRAKT_TIMEOUT_MS = 10_000;
export const TRAKT_TIMEOUT_LONG_MS = 15_000;

// ── Batch / Concurrency Limits ──────────────────────────────────────
export const BATCH_SIZE_API_ENRICH = 5;
export const BATCH_SIZE_DB_SYNC = 100;
export const BATCH_SIZE_MDBLIST = 5;
export const BATCH_SIZE_RD_CHECK = 50;
export const BATCH_SIZE_TRAKT_PUSH = 50;
export const MAX_IDS_PER_RESOLVE = 100;
export const MAX_ENRICH_PER_REQUEST = 200;
export const MAX_TRAKT_SHOW_CONCURRENCY = 5;

// ── Locale ──────────────────────────────────────────────────────────
export const TMDB_LANGUAGE = process.env.TMDB_LANGUAGE ?? "en-US";
