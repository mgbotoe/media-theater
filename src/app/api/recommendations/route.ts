import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { movieToCard, tvToCard } from "@/lib/converters";
import {
	getMovieRecommendations,
	getSimilarMovies,
	getSimilarTv,
	getTvRecommendations,
} from "@/lib/tmdb";
import { parseSlug } from "@/lib/utils";
import type { MediaCard } from "@/types/media";
import type { TmdbMovieListItem, TmdbTvListItem } from "@/types/tmdb";

export async function GET(request: NextRequest) {
	const slug = request.nextUrl.searchParams.get("slug");
	if (!slug) {
		return NextResponse.json({ cards: [] });
	}

	const parsed = parseSlug(slug);
	if (!parsed) {
		return NextResponse.json({ cards: [] });
	}

	try {
		// Fetch both recommendations and similar in parallel
		const [recsData, similarData] = await Promise.all([
			parsed.type === "movie"
				? getMovieRecommendations(parsed.tmdbId)
				: getTvRecommendations(parsed.tmdbId),
			parsed.type === "movie" ? getSimilarMovies(parsed.tmdbId) : getSimilarTv(parsed.tmdbId),
		]);

		// Merge and deduplicate — recommendations first (higher quality), similar as backfill
		const seen = new Set<number>();
		const merged: MediaCard[] = [];

		const toCard = (item: TmdbMovieListItem | TmdbTvListItem) =>
			parsed.type === "movie"
				? movieToCard(item as TmdbMovieListItem)
				: tvToCard(item as TmdbTvListItem);

		for (const item of recsData.results) {
			if (!seen.has(item.id)) {
				seen.add(item.id);
				merged.push(toCard(item));
			}
		}
		for (const item of similarData.results) {
			if (!seen.has(item.id)) {
				seen.add(item.id);
				merged.push(toCard(item));
			}
		}

		return NextResponse.json(
			{ cards: merged.slice(0, 30) },
			{ headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=600" } },
		);
	} catch {
		return NextResponse.json(
			{ cards: [] },
			{ headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30" } },
		);
	}
}
