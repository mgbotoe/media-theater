import type { Metadata } from "next";
import { tmdbProfileUrl } from "@/lib/constants";
import { getPersonDetails, getTrendingMovies, getTrendingTv } from "@/lib/tmdb";
import { type JumpToPerson, type PopularTonightPick, SearchClient } from "./search-client";

export const metadata: Metadata = {
	title: "Search",
	description: "Search for movies and TV shows",
};

// 6h revalidate — rotate jump-to + popular twice daily.
export const revalidate = 21600;

/**
 * Curated "Jump to" people — a mixed pool of directors + actors.
 * 5 are picked per 6h window via a date-seeded rotation so the surface
 * stays fresh without being random (SSR-stable for the cache lifetime).
 * Click navigates to /person/[tmdbId].
 */
const JUMP_TO_POOL: { id: number; role: "Director" | "Actor"; signature: string }[] = [
	{ id: 137427, role: "Director", signature: "Patience · palette · time." },
	{ id: 1190668, role: "Actor", signature: "Quiet intensity · range." },
	{ id: 608, role: "Director", signature: "Studio Ghibli · wonder · wind." },
	{ id: 54693, role: "Actor", signature: "Wit · vulnerability · edge." },
	{ id: 21684, role: "Director", signature: "Genre on a tightrope." },
	{ id: 488, role: "Director", signature: "Popcorn myth · kinetic." },
	{ id: 240, role: "Director", signature: "Crime · opera · weight." },
	{ id: 5655, role: "Director", signature: "Symmetry · pastel · melancholy." },
	{ id: 525, role: "Director", signature: "Obsession · precision · dread." },
	{ id: 5602, role: "Director", signature: "Lynchian dread · weird Americana." },
	{ id: 2710, role: "Director", signature: "Blood · ritual · spectacle." },
	{ id: 1223786, role: "Actor", signature: "Brooding gravitas · scale." },
	{ id: 74568, role: "Actor", signature: "Galactic weather · stoic." },
	{ id: 1245, role: "Actor", signature: "Charisma · craft · command." },
	{ id: 6193, role: "Actor", signature: "Chameleon · prestige · wit." },
	{ id: 1136406, role: "Actor", signature: "New-school sincerity · presence." },
];

function pickRotation<T>(pool: T[], count: number, seed: number): T[] {
	// Deterministic rotation — same seed yields same picks within a cache window.
	const indices = Array.from({ length: pool.length }, (_, i) => i);
	for (let i = indices.length - 1; i > 0; i--) {
		const j = Math.abs(Math.sin(seed * 9301 + i * 49297) * 233280) % (i + 1);
		[indices[i], indices[Math.floor(j)]] = [indices[Math.floor(j)], indices[i]];
	}
	return indices.slice(0, count).map((i) => pool[i]);
}

async function loadJumpToPeople(): Promise<JumpToPerson[]> {
	// Seed: 6h buckets since epoch → rotates 4× per day.
	const seed = Math.floor(Date.now() / (6 * 60 * 60 * 1000));
	const selection = pickRotation(JUMP_TO_POOL, 5, seed);
	const results = await Promise.all(
		selection.map(async (p) => {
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
		// Daily trending (not weekly) for actual "tonight" signal; mix movies + TV.
		const [movies, tv] = await Promise.all([getTrendingMovies("day"), getTrendingTv("day")]);
		const combined = [
			...movies.results.map((m) => ({
				id: m.id,
				title: m.title,
				date: m.release_date,
				vote: m.vote_average,
				popularity: m.popularity,
				kind: "movie" as const,
			})),
			...tv.results.map((s) => ({
				id: s.id,
				title: s.name,
				date: s.first_air_date,
				vote: s.vote_average,
				popularity: s.popularity,
				kind: "tv" as const,
			})),
		]
			.sort((a, b) => b.popularity - a.popularity)
			.slice(0, 5);

		return combined.map((m, i) => ({
			rank: i + 1,
			titleId: `${m.kind}-${m.id}`,
			title: m.title,
			score: m.vote ? Math.round(m.vote * 10) : null,
			year: m.date?.slice(0, 4) ?? null,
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
