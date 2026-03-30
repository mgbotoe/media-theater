import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { CACHE_TMDB_LONG } from "@/lib/config";
import { fetchTmdb } from "@/lib/tmdb";

export async function GET(request: NextRequest) {
	const type = request.nextUrl.searchParams.get("type");
	const id = request.nextUrl.searchParams.get("id");

	if (!type || !id || !["movie", "tv"].includes(type)) {
		return NextResponse.json({ posterPath: null }, { status: 400 });
	}

	try {
		const data = await fetchTmdb<{
			poster_path: string | null;
			title?: string;
			name?: string;
		}>(`/${type}/${id}`, undefined, CACHE_TMDB_LONG);

		return NextResponse.json(
			{ posterPath: data.poster_path, name: data.name ?? data.title ?? null },
			{ headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600" } },
		);
	} catch {
		return NextResponse.json(
			{ posterPath: null, name: null },
			{ headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60" } },
		);
	}
}
