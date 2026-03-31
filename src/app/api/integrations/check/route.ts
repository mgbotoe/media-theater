import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { CACHE_HEALTH_CHECK_MS } from "@/lib/config";
import { db } from "@/lib/db/client";
import { enrichmentCache } from "@/lib/db/schema";

/** In-memory cache for health check results (shared across requests within same process) */
const healthCache = new Map<
	string,
	{ result: { detail: string }; status: number; expiresAt: number }
>();

export async function GET(request: NextRequest) {
	const service = request.nextUrl.searchParams.get("service");
	if (!service) return NextResponse.json({ detail: "Missing service param" }, { status: 400 });

	// Return cached result if fresh
	const cached = healthCache.get(service);
	if (cached && Date.now() < cached.expiresAt) {
		return NextResponse.json(cached.result, { status: cached.status });
	}

	try {
		const { result, status } = await checkService(service);
		healthCache.set(service, { result, status, expiresAt: Date.now() + CACHE_HEALTH_CHECK_MS });
		return NextResponse.json(result, { status });
	} catch (error) {
		const message = error instanceof Error ? error.message : "Connection failed";
		const result = { detail: message };
		healthCache.set(service, {
			result,
			status: 500,
			expiresAt: Date.now() + CACHE_HEALTH_CHECK_MS,
		});
		return NextResponse.json(result, { status: 500 });
	}
}

async function checkService(
	service: string,
): Promise<{ result: { detail: string }; status: number }> {
	switch (service) {
		case "tmdb": {
			const key = process.env.TMDB_API_KEY;
			if (!key) return { result: { detail: "API key not set" }, status: 500 };
			const res = await fetch(`https://api.themoviedb.org/3/configuration?api_key=${key}`);
			if (!res.ok) return { result: { detail: `HTTP ${res.status}` }, status: 502 };
			return { result: { detail: "API key valid" }, status: 200 };
		}

		case "mdblist": {
			const key = process.env.MDBLIST_API_KEY;
			if (!key) return { result: { detail: "API key not set" }, status: 500 };
			const res = await fetch(`https://mdblist.com/api/user/?apikey=${key}`);
			if (!res.ok) return { result: { detail: `HTTP ${res.status}` }, status: 502 };
			return { result: { detail: "API key valid" }, status: 200 };
		}

		case "turso": {
			const url = process.env.TURSO_DATABASE_URL;
			if (!url) return { result: { detail: "URL not configured" }, status: 500 };
			const rows = await db
				.select({ titleId: enrichmentCache.titleId })
				.from(enrichmentCache)
				.limit(1)
				.all();
			return {
				result: { detail: `Connected (${rows.length >= 0 ? "OK" : "empty"})` },
				status: 200,
			};
		}

		case "realdebrid": {
			const key = process.env.REAL_DEBRID_API_KEY;
			if (!key) return { result: { detail: "API key not set" }, status: 500 };
			const res = await fetch("https://api.real-debrid.com/rest/1.0/user", {
				headers: { Authorization: `Bearer ${key}` },
			});
			if (!res.ok) return { result: { detail: `HTTP ${res.status}` }, status: 502 };
			const data = (await res.json()) as { type: string; expiration: string };
			const daysLeft = Math.ceil(
				(new Date(data.expiration).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
			);
			const detail =
				daysLeft > 0 ? `Premium active (${daysLeft} days remaining)` : "Premium expired";
			return { result: { detail }, status: 200 };
		}

		case "torrentio": {
			const rdKey = process.env.REAL_DEBRID_API_KEY;
			const url = rdKey
				? `https://torrentio.strem.fun/realdebrid=${rdKey}/stream/movie/tt0111161.json`
				: "https://torrentio.strem.fun/stream/movie/tt0111161.json";
			const res = await fetch(url);
			if (!res.ok) return { result: { detail: `HTTP ${res.status}` }, status: 502 };
			const data = (await res.json()) as { streams?: { name?: string }[] };
			const rdStreams = (data.streams || []).filter((s) => s.name?.includes("[RD+]"));
			const detail = rdKey
				? `${data.streams?.length || 0} streams (${rdStreams.length} RD cached)`
				: `${data.streams?.length || 0} streams (no RD key)`;
			return { result: { detail }, status: 200 };
		}

		case "trakt": {
			const clientId = process.env.TRAKT_CLIENT_ID;
			if (!clientId) return { result: { detail: "Client ID not set" }, status: 500 };
			return { result: { detail: "Client configured" }, status: 200 };
		}

		default:
			return { result: { detail: "Unknown service" }, status: 400 };
	}
}
