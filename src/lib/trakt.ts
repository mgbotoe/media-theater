import type { TraktHistoryItem, TraktOAuthToken } from "@/types/trakt";

const TRAKT_BASE = "https://api.trakt.tv";

function getClientId(): string {
	const id = process.env.TRAKT_CLIENT_ID;
	if (!id) throw new Error("TRAKT_CLIENT_ID is not set");
	return id;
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
		headers: {
			"Content-Type": "application/json",
			"User-Agent": "CineVault/1.0",
			"trakt-api-version": "2",
			"trakt-api-key": getClientId(),
		},
		body: JSON.stringify({
			code,
			client_id: getClientId(),
			client_secret: getClientSecret(),
			redirect_uri: redirectUri,
			grant_type: "authorization_code",
		}),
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
		headers: {
			"Content-Type": "application/json",
			"User-Agent": "CineVault/1.0",
			Authorization: `Bearer ${accessToken}`,
			"trakt-api-version": "2",
			"trakt-api-key": getClientId(),
		},
	});

	if (!res.ok) {
		throw new Error(`Trakt user profile error: ${res.status}`);
	}

	const data = (await res.json()) as {
		ids: { slug: string; trakt?: number };
		username: string;
	};
	return {
		id: data.ids?.trakt ?? 0,
		username: data.username,
	};
}

export async function refreshTraktToken(refreshToken: string): Promise<TraktOAuthToken> {
	const res = await fetch(`${TRAKT_BASE}/oauth/token`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"User-Agent": "CineVault/1.0",
			"trakt-api-version": "2",
			"trakt-api-key": getClientId(),
		},
		body: JSON.stringify({
			refresh_token: refreshToken,
			client_id: getClientId(),
			client_secret: getClientSecret(),
			redirect_uri: "http://localhost:3000/api/trakt/callback",
			grant_type: "refresh_token",
		}),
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
	const clientId = getClientId();
	const res = await fetch(`${TRAKT_BASE}/movies/boxoffice`, {
		headers: {
			"Content-Type": "application/json",
			"User-Agent": "CineVault/1.0",
			"trakt-api-version": "2",
			"trakt-api-key": clientId,
		},
		next: { revalidate: 3600 },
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
	const clientId = getClientId();
	const params = new URLSearchParams({ page: String(page), limit: String(limit) });
	if (startAt) params.set("start_at", startAt);
	const res = await fetch(`${TRAKT_BASE}/users/me/history?${params.toString()}`, {
		headers: {
			"Content-Type": "application/json",
			"User-Agent": "CineVault/1.0",
			Authorization: `Bearer ${accessToken}`,
			"trakt-api-version": "2",
			"trakt-api-key": clientId,
		},
	});

	if (!res.ok) {
		throw new Error(`Trakt history error: ${res.status}`);
	}

	const totalPages = Number(res.headers.get("x-pagination-page-count") || "1");
	const items = (await res.json()) as TraktHistoryItem[];
	return { items, totalPages };
}
