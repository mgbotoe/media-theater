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
	return `${TRAKT_BASE}/oauth/authorize?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}`;
}

export async function exchangeTraktCode(
	code: string,
	redirectUri: string,
): Promise<TraktOAuthToken> {
	const res = await fetch(`${TRAKT_BASE}/oauth/token`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			code,
			client_id: getClientId(),
			client_secret: getClientSecret(),
			redirect_uri: redirectUri,
			grant_type: "authorization_code",
		}),
	});

	if (!res.ok) {
		throw new Error(`Trakt OAuth error: ${res.status}`);
	}

	return (await res.json()) as TraktOAuthToken;
}

export async function getTraktHistory(
	accessToken: string,
	page: number = 1,
	limit: number = 50,
): Promise<{ items: TraktHistoryItem[]; totalPages: number }> {
	const clientId = getClientId();
	const res = await fetch(`${TRAKT_BASE}/users/me/history?page=${page}&limit=${limit}`, {
		headers: {
			"Content-Type": "application/json",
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
