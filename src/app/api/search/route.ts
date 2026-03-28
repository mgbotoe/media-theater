import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { movieToCard, multiSearchToCard, tvToCard } from "@/lib/enrich";
import { discoverMovies, discoverTv, searchMulti } from "@/lib/tmdb";
import type { MediaCard } from "@/types/media";

export async function GET(request: NextRequest) {
	const { searchParams } = request.nextUrl;
	const query = searchParams.get("q") || "";
	const type = searchParams.get("type") || "all";
	const genre = searchParams.get("genre") || "";
	const year = searchParams.get("year") || "";
	const page = Number(searchParams.get("page") || "1");

	try {
		let cards: MediaCard[] = [];
		let totalPages = 1;
		let totalResults = 0;

		if (query) {
			const results = await searchMulti(query, page);
			cards = results.results
				.filter((r) => {
					if (type === "movie") return r.media_type === "movie";
					if (type === "tv") return r.media_type === "tv";
					return r.media_type !== "person";
				})
				.map(multiSearchToCard)
				.filter((c): c is MediaCard => c !== null);
			totalPages = results.total_pages;
			totalResults = results.total_results;
		} else {
			const filters = {
				page,
				sortBy: "popularity.desc",
				withGenres: genre || undefined,
				...(type !== "tv" && year ? { primaryReleaseYear: Number(year) } : {}),
				...(type === "tv" && year ? { firstAirDateYear: Number(year) } : {}),
			};

			if (type === "tv") {
				const results = await discoverTv(filters);
				cards = results.results.map(tvToCard);
				totalPages = results.total_pages;
				totalResults = results.total_results;
			} else if (type === "movie") {
				const results = await discoverMovies(filters);
				cards = results.results.map(movieToCard);
				totalPages = results.total_pages;
				totalResults = results.total_results;
			} else {
				const [movies, tv] = await Promise.all([
					discoverMovies({ ...filters, primaryReleaseYear: year ? Number(year) : undefined }),
					discoverTv({ ...filters, firstAirDateYear: year ? Number(year) : undefined }),
				]);
				cards = [...movies.results.map(movieToCard), ...tv.results.map(tvToCard)].sort(
					(a, b) => (b.score ?? 0) - (a.score ?? 0),
				);
				totalPages = Math.max(movies.total_pages, tv.total_pages);
				totalResults = movies.total_results + tv.total_results;
			}
		}

		return NextResponse.json({ cards, totalPages, totalResults });
	} catch (error) {
		console.error("Search API error:", error);
		return NextResponse.json({ cards: [], totalPages: 0, totalResults: 0 }, { status: 500 });
	}
}
