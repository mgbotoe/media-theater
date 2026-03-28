import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getMovieCredits, getMovieDetails, getTvCredits, getTvDetails } from "@/lib/tmdb";
import { parseSlug } from "@/lib/utils";

export interface EnrichedDiaryEntry {
	titleId: string;
	runtime: number | null;
	genres: string[];
	cast: { name: string; id: number }[];
	voteAverage: number;
}

export async function POST(request: NextRequest) {
	try {
		const body: { titleIds: string[] } = await request.json();
		const titleIds = (body.titleIds || []).slice(0, 50);

		const results: EnrichedDiaryEntry[] = await Promise.all(
			titleIds.map(async (titleId) => {
				const parsed = parseSlug(titleId);
				if (!parsed) {
					return { titleId, runtime: null, genres: [], cast: [], voteAverage: 0 };
				}

				try {
					if (parsed.type === "movie") {
						const [details, credits] = await Promise.all([
							getMovieDetails(parsed.tmdbId),
							getMovieCredits(parsed.tmdbId),
						]);
						return {
							titleId,
							runtime: details.runtime,
							genres: details.genres.map((g) => g.name),
							cast: credits.cast.slice(0, 5).map((c) => ({ name: c.name, id: c.id })),
							voteAverage: details.vote_average,
						};
					}

					const [details, credits] = await Promise.all([
						getTvDetails(parsed.tmdbId),
						getTvCredits(parsed.tmdbId),
					]);
					return {
						titleId,
						runtime: details.episode_run_time[0] || null,
						genres: details.genres.map((g) => g.name),
						cast: credits.cast.slice(0, 5).map((c) => ({ name: c.name, id: c.id })),
						voteAverage: details.vote_average,
					};
				} catch {
					return { titleId, runtime: null, genres: [], cast: [], voteAverage: 0 };
				}
			}),
		);

		return NextResponse.json({ entries: results });
	} catch {
		return NextResponse.json({ entries: [] }, { status: 500 });
	}
}
