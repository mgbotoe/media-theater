import {
	CACHE_TRAKT,
	CACHE_TRAKT_USER,
	TRAKT_TIMEOUT_LONG_MS,
	TRAKT_TIMEOUT_MS,
} from "@/lib/config";
import { EMOJI_SCORES } from "@/lib/ratings";
import { parseSlug } from "@/lib/utils";
import type {
	TraktHistoryItem,
	TraktLastActivities,
	TraktOAuthToken,
	TraktUserStats,
} from "@/types/trakt";

const TRAKT_BASE = "https://api.trakt.tv";
const TRAKT_REDIRECT_URI =
	process.env.TRAKT_REDIRECT_URI || "http://localhost:3000/api/trakt/callback";

export function getClientId(): string {
	const id = process.env.TRAKT_CLIENT_ID;
	if (!id) throw new Error("TRAKT_CLIENT_ID is not set");
	return id;
}

/** Shared Trakt API headers. Pass accessToken for authenticated endpoints, omit for public. */
export function traktHeaders(accessToken?: string): Record<string, string> {
	const headers: Record<string, string> = {
		"Content-Type": "application/json",
		"User-Agent": "CineVault/1.0",
		"trakt-api-version": "2",
		"trakt-api-key": getClientId(),
	};
	if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
	return headers;
}

function getClientSecret(): string {
	const secret = process.env.TRAKT_CLIENT_SECRET;
	if (!secret) throw new Error("TRAKT_CLIENT_SECRET is not set");
	return secret;
}

export function getTraktAuthUrl(redirectUri: string): string {
	const clientId = getClientId();
	const url = new URL(`${TRAKT_BASE}/oauth/authorize`);
	url.searchParams.set("response_type", "code");
	url.searchParams.set("client_id", clientId);
	url.searchParams.set("redirect_uri", redirectUri);
	return url.toString();
}

export async function exchangeTraktCode(
	code: string,
	redirectUri: string,
): Promise<TraktOAuthToken> {
	const res = await fetch(`${TRAKT_BASE}/oauth/token`, {
		method: "POST",
		headers: traktHeaders(),
		body: JSON.stringify({
			code,
			client_id: getClientId(),
			client_secret: getClientSecret(),
			redirect_uri: redirectUri,
			grant_type: "authorization_code",
		}),
		signal: AbortSignal.timeout(10000),
	});

	if (!res.ok) {
		const errorBody = await res.text();
		console.error("Trakt token exchange failed:", {
			status: res.status,
			body: errorBody,
			redirectUri,
			clientId: getClientId().slice(0, 8) + "...",
		});
		throw new Error(`Trakt OAuth error: ${res.status} — ${errorBody}`);
	}

	return (await res.json()) as TraktOAuthToken;
}

export interface TraktUserProfile {
	id: number;
	username: string;
}

export async function getTraktUserProfile(accessToken: string): Promise<TraktUserProfile> {
	const res = await fetch(`${TRAKT_BASE}/users/me`, {
		headers: traktHeaders(accessToken),
	});

	if (!res.ok) {
		throw new Error(`Trakt user profile error: ${res.status}`);
	}

	const data = (await res.json()) as {
		ids: { slug: string; trakt?: number; uuid?: string };
		username: string;
	};
	const traktId = data.ids?.trakt;
	if (traktId && traktId > 0) {
		return { id: traktId, username: data.username };
	}
	// Fallback: some Trakt accounts don't expose a numeric ID.
	// Derive a stable integer from the slug so the DB primary key stays consistent.
	const slug = data.ids?.slug ?? data.username;
	if (!slug) {
		throw new Error(`Trakt user profile has no usable identifier: ${JSON.stringify(data.ids)}`);
	}
	let hash = 0;
	for (let i = 0; i < slug.length; i++) {
		hash = ((hash << 5) - hash + slug.charCodeAt(i)) | 0;
	}
	// Ensure positive and within safe integer range
	const derivedId = Math.abs(hash) || 1;
	console.log(`[Trakt] No numeric ID for "${slug}", using derived ID: ${derivedId}`);
	return { id: derivedId, username: data.username };
}

export async function refreshTraktToken(
	refreshToken: string,
	redirectUri?: string,
): Promise<TraktOAuthToken> {
	const uri = redirectUri || TRAKT_REDIRECT_URI;
	const res = await fetch(`${TRAKT_BASE}/oauth/token`, {
		method: "POST",
		headers: traktHeaders(),
		body: JSON.stringify({
			refresh_token: refreshToken,
			client_id: getClientId(),
			client_secret: getClientSecret(),
			redirect_uri: uri,
			grant_type: "refresh_token",
		}),
		signal: AbortSignal.timeout(10000),
	});

	if (!res.ok) {
		const errorBody = await res.text();
		console.error("Trakt token refresh failed:", {
			status: res.status,
			body: errorBody,
		});
		throw new Error(`Trakt refresh error: ${res.status} — ${errorBody}`);
	}

	return (await res.json()) as TraktOAuthToken;
}

export interface TraktBoxOfficeMovie {
	revenue: number;
	movie: {
		title: string;
		year: number;
		ids: {
			trakt: number;
			slug: string;
			imdb: string;
			tmdb: number;
		};
	};
}

export async function getTraktBoxOffice(): Promise<TraktBoxOfficeMovie[]> {
	const res = await fetch(`${TRAKT_BASE}/movies/boxoffice`, {
		headers: traktHeaders(),
		next: { revalidate: CACHE_TRAKT },
	});

	if (!res.ok) {
		throw new Error(`Trakt box office error: ${res.status}`);
	}

	return (await res.json()) as TraktBoxOfficeMovie[];
}

export async function getTraktHistory(
	accessToken: string,
	page: number = 1,
	limit: number = 50,
	startAt?: string,
): Promise<{ items: TraktHistoryItem[]; totalPages: number }> {
	const params = new URLSearchParams({ page: String(page), limit: String(limit) });
	if (startAt) params.set("start_at", startAt);
	const res = await fetch(`${TRAKT_BASE}/users/me/history?${params.toString()}`, {
		headers: traktHeaders(accessToken),
	});

	if (!res.ok) {
		throw new Error(`Trakt history error: ${res.status}`);
	}

	const totalPages = Number(res.headers.get("x-pagination-page-count") || "1");
	const items = (await res.json()) as TraktHistoryItem[];
	return { items, totalPages };
}

// ── Calendar ──

export interface TraktCalendarEpisode {
	first_aired: string;
	episode: {
		season: number;
		number: number;
		title: string;
		runtime: number | null;
		ids: { trakt: number; tvdb: number | null; imdb: string | null; tmdb: number | null };
	};
	show: {
		title: string;
		year: number;
		ids: { trakt: number; slug: string; imdb: string | null; tmdb: number | null };
	};
}

export async function getTraktCalendar(
	accessToken: string,
	startDate: string,
	days: number,
): Promise<TraktCalendarEpisode[]> {
	const res = await fetch(`${TRAKT_BASE}/calendars/my/shows/${startDate}/${days}`, {
		headers: traktHeaders(accessToken),
		signal: AbortSignal.timeout(TRAKT_TIMEOUT_MS),
		next: { revalidate: CACHE_TRAKT_USER },
	});
	if (!res.ok) throw new Error(`Trakt calendar error: ${res.status}`);
	return (await res.json()) as TraktCalendarEpisode[];
}

// ── Two-Way Sync: Push to Trakt ──

interface TraktSyncEntry {
	titleId: string;
	mediaType: "movie" | "tv";
	watchedAt: string;
	rating?: string | null;
}

interface TraktSyncResult {
	added: { movies: number; episodes: number };
	notFound: { movies: number; episodes: number };
	notFoundTmdbIds: number[];
}

/**
 * Push watch history to Trakt. Accepts batch of entries.
 * Trakt is idempotent — pushing the same watch twice is a no-op.
 */
export async function pushToTraktHistory(
	accessToken: string,
	entries: TraktSyncEntry[],
): Promise<TraktSyncResult> {
	const movies = entries
		.filter((e) => e.mediaType === "movie")
		.flatMap((e) => {
			const parsed = parseSlug(e.titleId);
			if (!parsed) {
				console.warn(`[TraktPush] Skipping invalid titleId: ${e.titleId}`);
				return [];
			}
			return [{ watched_at: e.watchedAt, ids: { tmdb: parsed.tmdbId } }];
		});

	const shows = entries
		.filter((e) => e.mediaType === "tv")
		.flatMap((e) => {
			const parsed = parseSlug(e.titleId);
			if (!parsed) {
				console.warn(`[TraktPush] Skipping invalid titleId: ${e.titleId}`);
				return [];
			}
			return [{ watched_at: e.watchedAt, ids: { tmdb: parsed.tmdbId } }];
		});

	const res = await fetch(`${TRAKT_BASE}/sync/history`, {
		method: "POST",
		headers: traktHeaders(accessToken),
		body: JSON.stringify({ movies, shows }),
		signal: AbortSignal.timeout(TRAKT_TIMEOUT_MS),
	});

	if (!res.ok) {
		throw new Error(`Trakt push history error: ${res.status}`);
	}

	const data = (await res.json()) as {
		added: { movies: number; episodes: number };
		not_found: { movies: { ids: { tmdb: number } }[]; shows: { ids: { tmdb: number } }[] };
	};

	return {
		added: data.added,
		notFound: {
			movies: data.not_found.movies.length,
			episodes: data.not_found.shows.length,
		},
		notFoundTmdbIds: [
			...data.not_found.movies.map((m) => m.ids.tmdb),
			...data.not_found.shows.map((s) => s.ids.tmdb),
		],
	};
}

/**
 * Push ratings to Trakt. Maps emoji → 1-10 scale.
 * Only pushes entries that have a non-empty rating.
 */
export async function pushToTraktRatings(
	accessToken: string,
	entries: TraktSyncEntry[],
): Promise<{ added: number; notFound: number }> {
	const rated = entries.filter((e) => e.rating && EMOJI_SCORES[e.rating] !== undefined);
	if (rated.length === 0) return { added: 0, notFound: 0 };

	const movies = rated
		.filter((e) => e.mediaType === "movie")
		.flatMap((e) => {
			const parsed = parseSlug(e.titleId);
			if (!parsed) return [];
			return [
				{ rating: EMOJI_SCORES[e.rating!], rated_at: e.watchedAt, ids: { tmdb: parsed.tmdbId } },
			];
		});

	const shows = rated
		.filter((e) => e.mediaType === "tv")
		.flatMap((e) => {
			const parsed = parseSlug(e.titleId);
			if (!parsed) return [];
			return [
				{ rating: EMOJI_SCORES[e.rating!], rated_at: e.watchedAt, ids: { tmdb: parsed.tmdbId } },
			];
		});

	const res = await fetch(`${TRAKT_BASE}/sync/ratings`, {
		method: "POST",
		headers: traktHeaders(accessToken),
		body: JSON.stringify({ movies, shows }),
		signal: AbortSignal.timeout(TRAKT_TIMEOUT_MS),
	});

	if (!res.ok) {
		throw new Error(`Trakt push ratings error: ${res.status}`);
	}

	const data = (await res.json()) as {
		added: { movies: number; shows: number };
		not_found: { movies: unknown[]; shows: unknown[] };
	};

	return {
		added: data.added.movies + data.added.shows,
		notFound: data.not_found.movies.length + data.not_found.shows.length,
	};
}

/** Reverse mapping: Trakt 1-10 score → closest emoji */
export function traktScoreToEmoji(score: number): string | null {
	if (score >= 9) return "🤩";
	if (score === 8) return "😍";
	if (score >= 6) return "😊";
	if (score === 5) return "😐";
	if (score >= 3) return "😴";
	if (score >= 1) return "😤";
	return null;
}

export interface TraktRatingItem {
	rated_at: string;
	rating: number;
	type: "movie" | "show";
	movie?: { title: string; year: number; ids: { tmdb: number; imdb: string } };
	show?: { title: string; year: number; ids: { tmdb: number; imdb: string } };
}

/** Pull user ratings from Trakt for movies and shows (paginated). */
export async function getTraktRatings(
	accessToken: string,
	type: "movies" | "shows",
	startDate?: string,
): Promise<TraktRatingItem[]> {
	const allItems: TraktRatingItem[] = [];
	let page = 1;

	for (;;) {
		const params = new URLSearchParams({ page: String(page), limit: "1000" });
		if (startDate) params.set("start_date", startDate);
		const res = await fetch(`${TRAKT_BASE}/users/me/ratings/${type}?${params.toString()}`, {
			headers: traktHeaders(accessToken),
			signal: AbortSignal.timeout(TRAKT_TIMEOUT_LONG_MS),
			next: { revalidate: CACHE_TRAKT_USER },
		});

		if (!res.ok) {
			throw new Error(`Trakt get ratings error: ${res.status}`);
		}

		const items = (await res.json()) as TraktRatingItem[];
		allItems.push(...items);

		const totalPages = Number(res.headers.get("x-pagination-page-count") || "1");
		if (page >= totalPages) break;
		page++;
	}

	return allItems;
}

// ── Trakt Watchlist ──

export interface TraktWatchlistItem {
	rank: number;
	id: number;
	listed_at: string;
	notes: string | null;
	type: "movie" | "show";
	movie?: {
		title: string;
		year: number;
		ids: { trakt: number; slug: string; imdb: string | null; tmdb: number | null };
	};
	show?: {
		title: string;
		year: number;
		ids: { trakt: number; slug: string; imdb: string | null; tmdb: number | null };
	};
}

/** Pull user's Trakt watchlist (paginated). */
export async function getTraktWatchlist(accessToken: string): Promise<TraktWatchlistItem[]> {
	const allItems: TraktWatchlistItem[] = [];
	let page = 1;

	for (;;) {
		const res = await fetch(
			`${TRAKT_BASE}/users/me/watchlist?page=${page}&limit=500&sort=added,asc`,
			{
				headers: traktHeaders(accessToken),
				signal: AbortSignal.timeout(TRAKT_TIMEOUT_LONG_MS),
				next: { revalidate: CACHE_TRAKT_USER },
			},
		);

		if (!res.ok) throw new Error(`Trakt watchlist error: ${res.status}`);

		const items = (await res.json()) as TraktWatchlistItem[];
		allItems.push(...items);

		const totalPages = Number(res.headers.get("x-pagination-page-count") || "1");
		if (page >= totalPages) break;
		page++;
	}

	return allItems;
}

// ── Trakt Collection ──

export interface TraktCollectionItem {
	collected_at: string;
	updated_at: string;
	movie?: {
		title: string;
		year: number;
		ids: { trakt: number; slug: string; imdb: string | null; tmdb: number | null };
	};
	show?: {
		title: string;
		year: number;
		ids: { trakt: number; slug: string; imdb: string | null; tmdb: number | null };
	};
}

/** Pull user's Trakt collection for movies or shows (not paginated by Trakt). */
export async function getTraktCollection(
	accessToken: string,
	type: "movies" | "shows",
): Promise<TraktCollectionItem[]> {
	const res = await fetch(`${TRAKT_BASE}/users/me/collection/${type}`, {
		headers: traktHeaders(accessToken),
		signal: AbortSignal.timeout(TRAKT_TIMEOUT_LONG_MS),
		next: { revalidate: CACHE_TRAKT_USER },
	});

	if (!res.ok) throw new Error(`Trakt collection error: ${res.status}`);

	return (await res.json()) as TraktCollectionItem[];
}

/** Get timestamps of last activity across Trakt sync categories. */
export async function getTraktLastActivities(accessToken: string): Promise<TraktLastActivities> {
	const res = await fetch(`${TRAKT_BASE}/sync/last-activities`, {
		headers: traktHeaders(accessToken),
		signal: AbortSignal.timeout(TRAKT_TIMEOUT_MS),
	});

	if (!res.ok) throw new Error(`Trakt last-activities error: ${res.status}`);

	return (await res.json()) as TraktLastActivities;
}

/**
 * Add items to the user's Trakt watchlist via POST /sync/watchlist.
 * Batches movies + TV shows in a single request.
 * Trakt is idempotent — adding an item already in the watchlist returns it in `existing`, not an error.
 */
export async function addToTraktWatchlist(
	accessToken: string,
	items: { tmdbId: number; mediaType: "movie" | "tv" }[],
): Promise<{
	added: { movies: number; shows: number };
	existing: { movies: number; shows: number };
	not_found: { movies: { ids: { tmdb: number } }[]; shows: { ids: { tmdb: number } }[] };
}> {
	const movies = items
		.filter((i) => i.mediaType === "movie")
		.map((i) => ({ ids: { tmdb: i.tmdbId } }));
	const shows = items.filter((i) => i.mediaType === "tv").map((i) => ({ ids: { tmdb: i.tmdbId } }));

	const res = await fetch(`${TRAKT_BASE}/sync/watchlist`, {
		method: "POST",
		headers: traktHeaders(accessToken),
		body: JSON.stringify({ movies, shows }),
		signal: AbortSignal.timeout(TRAKT_TIMEOUT_MS),
	});

	if (!res.ok) {
		throw new Error(`Trakt add watchlist error: ${res.status}`);
	}

	return (await res.json()) as {
		added: { movies: number; shows: number };
		existing: { movies: number; shows: number };
		not_found: { movies: { ids: { tmdb: number } }[]; shows: { ids: { tmdb: number } }[] };
	};
}

/** Get user's overall Trakt stats (movies/shows/episodes watched, minutes, ratings). */
export async function getTraktUserStats(accessToken: string): Promise<TraktUserStats> {
	const res = await fetch(`${TRAKT_BASE}/users/me/stats`, {
		headers: traktHeaders(accessToken),
		signal: AbortSignal.timeout(TRAKT_TIMEOUT_MS),
		next: { revalidate: CACHE_TRAKT_USER },
	});

	if (!res.ok) throw new Error(`Trakt user stats error: ${res.status}`);

	return (await res.json()) as TraktUserStats;
}
