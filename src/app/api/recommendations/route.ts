import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { movieToCard, tvToCard } from "@/lib/converters";
import { getMovieRecommendations, getTvRecommendations } from "@/lib/tmdb";
import { parseSlug } from "@/lib/utils";
import type { MediaCard } from "@/types/media";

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
		const data =
			parsed.type === "movie"
				? await getMovieRecommendations(parsed.tmdbId)
				: await getTvRecommendations(parsed.tmdbId);

		const cards: MediaCard[] = data.results
			.slice(0, 10)
			.map((item) =>
				parsed.type === "movie"
					? movieToCard(item as import("@/types/tmdb").TmdbMovieListItem)
					: tvToCard(item as import("@/types/tmdb").TmdbTvListItem),
			);

		return NextResponse.json({ cards });
	} catch {
		return NextResponse.json({ cards: [] });
	}
}
