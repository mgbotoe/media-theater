import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { movieToCard, multiSearchToCard, tvToCard } from "@/lib/converters";
import {
	discoverAnimeMovies,
	discoverAnimeTv,
	discoverMovies,
	discoverTv,
	searchMulti,
} from "@/lib/tmdb-discover";
import type { MediaCard } from "@/types/media";

export async function GET(request: NextRequest) {
	const { searchParams } = request.nextUrl;
	const query = searchParams.get("q") || "";
	const type = searchParams.get("type") || "all";
	const genre = searchParams.get("genre") || "";
	const year = searchParams.get("year") || "";
	const minRating = searchParams.get("minRating") || "";
	const runtime = searchParams.get("runtime") || "";
	const certification = searchParams.get("certification") || "";
	const provider = searchParams.get("provider") || "";
	const rawPage = Number(searchParams.get("page") || "1");
	const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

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
					if (type === "anime") return r.media_type !== "person";
					return r.media_type !== "person";
				})
				.map(multiSearchToCard)
				.filter((c): c is MediaCard => c !== null);

			// For anime search, filter to anime results only
			if (type === "anime") {
				cards = cards.filter((c) => c.isAnime);
			}

			totalPages = results.total_pages;
			totalResults = results.total_results;
		} else if (type === "anime") {
			const [movies, tv] = await Promise.all([
				discoverAnimeMovies({
					page,
					sortBy: "popularity.desc",
					voteCountGte: genre || year || minRating ? undefined : 50,
					withGenres: genre ? `16,${genre}` : undefined,
					primaryReleaseYear: year ? Number(year) : undefined,
					voteAverageGte: minRating ? Number(minRating) : undefined,
				}),
				discoverAnimeTv({
					page,
					sortBy: "popularity.desc",
					voteCountGte: genre || year || minRating ? undefined : 50,
					withGenres: genre ? `16,${genre}` : undefined,
					firstAirDateYear: year ? Number(year) : undefined,
					voteAverageGte: minRating ? Number(minRating) : undefined,
				}),
			]);
			cards = [...movies.results.map(movieToCard), ...tv.results.map(tvToCard)].sort(
				(a, b) => (b.score ?? 0) - (a.score ?? 0),
			);
			totalPages = Math.max(movies.total_pages, tv.total_pages);
			totalResults = movies.total_results + tv.total_results;
		} else {
			const [runtimeGte, runtimeLte] = parseRuntime(runtime);

			const baseFilters = {
				page,
				sortBy: "popularity.desc",
				withGenres: genre || undefined,
				voteAverageGte: minRating ? Number(minRating) : undefined,
				withRuntimeGte: runtimeGte,
				withRuntimeLte: runtimeLte,
				withWatchProviders: provider || undefined,
				watchRegion: provider ? "US" : undefined,
			};

			if (type === "tv") {
				const results = await discoverTv({
					...baseFilters,
					firstAirDateYear: year ? Number(year) : undefined,
				});
				cards = results.results.map(tvToCard);
				totalPages = results.total_pages;
				totalResults = results.total_results;
			} else if (type === "movie") {
				const results = await discoverMovies({
					...baseFilters,
					primaryReleaseYear: year ? Number(year) : undefined,
					certification: certification || undefined,
					certificationCountry: certification ? "US" : undefined,
				});
				cards = results.results.map(movieToCard);
				totalPages = results.total_pages;
				totalResults = results.total_results;
			} else {
				const [movies, tv] = await Promise.all([
					discoverMovies({
						...baseFilters,
						primaryReleaseYear: year ? Number(year) : undefined,
						certification: certification || undefined,
						certificationCountry: certification ? "US" : undefined,
					}),
					discoverTv({
						...baseFilters,
						firstAirDateYear: year ? Number(year) : undefined,
					}),
				]);
				cards = [...movies.results.map(movieToCard), ...tv.results.map(tvToCard)].sort(
					(a, b) => (b.score ?? 0) - (a.score ?? 0),
				);
				totalPages = Math.max(movies.total_pages, tv.total_pages);
				totalResults = movies.total_results + tv.total_results;
			}
		}

		return NextResponse.json(
			{ cards, totalPages, totalResults },
			{ headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=600" } },
		);
	} catch (error) {
		console.error("Search API error:", error);
		return NextResponse.json(
			{ cards: [], totalPages: 0, totalResults: 0 },
			{
				status: 500,
				headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30" },
			},
		);
	}
}

function parseRuntime(runtime: string): [number | undefined, number | undefined] {
	if (!runtime) return [undefined, undefined];
	const [min, max] = runtime.split("-").map(Number);
	return [min || undefined, max || undefined];
}
