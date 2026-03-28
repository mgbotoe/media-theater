import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { enrichmentCache } from "@/lib/db/schema";

export async function GET(request: NextRequest) {
	const service = request.nextUrl.searchParams.get("service");

	try {
		switch (service) {
			case "tmdb": {
				const key = process.env.TMDB_API_KEY;
				if (!key) return NextResponse.json({ detail: "API key not set" }, { status: 500 });
				const res = await fetch(`https://api.themoviedb.org/3/configuration?api_key=${key}`);
				if (!res.ok) return NextResponse.json({ detail: `HTTP ${res.status}` }, { status: 502 });
				return NextResponse.json({ detail: "API key valid" });
			}

			case "mdblist": {
				const key = process.env.MDBLIST_API_KEY;
				if (!key) return NextResponse.json({ detail: "API key not set" }, { status: 500 });
				const res = await fetch(`https://mdblist.com/api/user/?apikey=${key}`);
				if (!res.ok) return NextResponse.json({ detail: `HTTP ${res.status}` }, { status: 502 });
				return NextResponse.json({ detail: "API key valid" });
			}

			case "turso": {
				const url = process.env.TURSO_DATABASE_URL;
				if (!url) return NextResponse.json({ detail: "URL not configured" }, { status: 500 });
				// Simple query to verify connection
				const rows = await db
					.select({ titleId: enrichmentCache.titleId })
					.from(enrichmentCache)
					.limit(1)
					.all();
				return NextResponse.json({
					detail: `Connected (${rows.length >= 0 ? "OK" : "empty"})`,
				});
			}

			case "realdebrid": {
				const key = process.env.REAL_DEBRID_API_KEY;
				if (!key) return NextResponse.json({ detail: "API key not set" }, { status: 500 });
				const res = await fetch("https://api.real-debrid.com/rest/1.0/user", {
					headers: { Authorization: `Bearer ${key}` },
				});
				if (!res.ok) return NextResponse.json({ detail: `HTTP ${res.status}` }, { status: 502 });
				const data = (await res.json()) as {
					type: string;
					expiration: string;
				};
				const daysLeft = Math.ceil(
					(new Date(data.expiration).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
				);
				const status =
					daysLeft > 0 ? `Premium active (${daysLeft} days remaining)` : "Premium expired";
				return NextResponse.json({ detail: status });
			}

			case "torrentio": {
				const rdKey = process.env.REAL_DEBRID_API_KEY;
				// Test with a known IMDB ID
				const url = rdKey
					? `https://torrentio.strem.fun/realdebrid=${rdKey}/stream/movie/tt0111161.json`
					: "https://torrentio.strem.fun/stream/movie/tt0111161.json";
				const res = await fetch(url);
				if (!res.ok) return NextResponse.json({ detail: `HTTP ${res.status}` }, { status: 502 });
				const data = (await res.json()) as {
					streams?: { name?: string }[];
				};
				const rdStreams = (data.streams || []).filter((s) => s.name?.includes("[RD+]"));
				const detail = rdKey
					? `${data.streams?.length || 0} streams (${rdStreams.length} RD cached)`
					: `${data.streams?.length || 0} streams (no RD key)`;
				return NextResponse.json({ detail });
			}

			case "trakt": {
				const clientId = process.env.TRAKT_CLIENT_ID;
				if (!clientId) return NextResponse.json({ detail: "Client ID not set" }, { status: 500 });
				return NextResponse.json({
					detail: "Client configured",
				});
			}

			default:
				return NextResponse.json({ detail: "Unknown service" }, { status: 400 });
		}
	} catch (error) {
		const message = error instanceof Error ? error.message : "Connection failed";
		return NextResponse.json({ detail: message }, { status: 500 });
	}
}
