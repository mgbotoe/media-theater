import type { Metadata } from "next";
import { tmdbProfileUrl } from "@/lib/constants";
import { getPersonDetails, getTrendingMovies } from "@/lib/tmdb";
import { SearchClient, type JumpToPerson, type PopularTonightPick } from "./search-client";

export const metadata: Metadata = {
	title: "Search",
	description: "Search for movies and TV shows",
};

// 12h revalidate — popular + jump-to are editorial seeds, cache aggressively.
export const revalidate = 43200;

/**
 * Hardcoded "Jump to" people — a curated mix of directors + actors.
 * Click navigates to /person/[tmdbId]. Profile photos fetched server-side;
 * fall back to initials monogram client-side when photo missing.
 */
const JUMP_TO_IDS: { id: number; role: "Director" | "Actor"; signature: string }[] = [
	{ id: 137427, role: "Director", signature: "Patience · palette · time." },
	{ id: 1190668, role: "Actor", signature: "Quiet intensity · range." },
	{ id: 608, role: "Director", signature: "Studio Ghibli · wonder · wind." },
	{ id: 54693, role: "Actor", signature: "Wit · vulnerability · edge." },
	{ id: 21684, role: "Director", signature: "Genre on a tightrope." },
];

async function loadJumpToPeople(): Promise<JumpToPerson[]> {
	const results = await Promise.all(
		JUMP_TO_IDS.map(async (p) => {
			try {
				const person = await getPersonDetails(p.id);
				return {
					id: p.id,
					name: person.name,
					role: p.role,
					signature: p.signature,
					profileUrl: person.profile_path ? tmdbProfileUrl(person.profile_path, "md") : null,
				};
			} catch {
				return null;
			}
		}),
	);
	return results.filter((r): r is JumpToPerson => r !== null);
}

async function loadPopularTonight(): Promise<PopularTonightPick[]> {
	try {
		const trending = await getTrendingMovies("week");
		return trending.results.slice(0, 5).map((m, i) => ({
			rank: i + 1,
			titleId: `movie-${m.id}`,
			title: m.title,
			score: m.vote_average ? Math.round(m.vote_average * 10) : null,
			year: m.release_date?.slice(0, 4) ?? null,
		}));
	} catch {
		return [];
	}
}

export default async function SearchPage() {
	const [jumpToPeople, popularTonight] = await Promise.all([
		loadJumpToPeople(),
		loadPopularTonight(),
	]);
	return <SearchClient jumpToPeople={jumpToPeople} popularTonight={popularTonight} />;
}
