import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { movieToCard, tvToCard } from "@/lib/converters";
import {
	getMovieRecommendations,
	getSimilarMovies,
	getSimilarTv,
	getTvRecommendations,
} from "@/lib/tmdb";
import { discoverMovies, discoverTv } from "@/lib/tmdb-discover";
import { parseSlug } from "@/lib/utils";
import type { MediaCard } from "@/types/media";
import type { TmdbMovieListItem, TmdbTvListItem } from "@/types/tmdb";

const CACHE_OK = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=600" };
const CACHE_ERR = { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30" };

export async function GET(request: NextRequest) {
	const { searchParams } = request.nextUrl;
	const slug = searchParams.get("slug");
	const pattern = searchParams.get("pattern") as "director" | "actor" | "genre" | "studio" | null;
	const id = searchParams.get("id");
	const mediaType = searchParams.get("mediaType") as "movie" | "tv" | null;

	// Pattern-based discovery route
	if (pattern && id) {
		try {
			const numericId = Number(id);
			let cards: MediaCard[] = [];

			if (pattern === "director") {
				const data = await discoverMovies({
					withCrew: numericId,
					sortBy: "vote_average.desc",
					voteCountGte: 100,
				});
				cards = data.results.map((item) => movieToCard(item as TmdbMovieListItem));
			} else if (pattern === "actor") {
				const data = await discoverMovies({ withCast: numericId });
				cards = data.results.map((item) => movieToCard(item as TmdbMovieListItem));
			} else if (pattern === "genre") {
				if (mediaType === "tv") {
					const data = await discoverTv({ withGenres: id });
					cards = data.results.map((item) => tvToCard(item as TmdbTvListItem));
				} else {
					const data = await discoverMovies({ withGenres: id });
					cards = data.results.map((item) => movieToCard(item as TmdbMovieListItem));
				}
			} else if (pattern === "studio") {
				const data = await discoverMovies({ withCompanies: numericId });
				cards = data.results.map((item) => movieToCard(item as TmdbMovieListItem));
			}

			return NextResponse.json({ cards: cards.slice(0, 30) }, { headers: CACHE_OK });
		} catch {
			return NextResponse.json({ cards: [] }, { headers: CACHE_ERR });
		}
	}

	// Slug-based route (existing behavior — "Because You Watched")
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

		return NextResponse.json({ cards: merged.slice(0, 30) }, { headers: CACHE_OK });
	} catch {
		return NextResponse.json({ cards: [] }, { headers: CACHE_ERR });
	}
}
