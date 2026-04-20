import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fetchTmdb } from "@/lib/tmdb";
import { parseSlug } from "@/lib/utils";
import type { TmdbCastMember, TmdbCrewMember, TmdbMovieDetails } from "@/types/tmdb";

export interface DiaryPattern {
	type: "director" | "actor" | "genre" | "studio";
	id: number | string;
	name: string;
	count: number;
	sourceTitles: string[];
}

export interface DiaryPatternsResponse {
	patterns: DiaryPattern[];
}

interface TitleDetails {
	slug: string;
	title: string;
	credits: { cast: TmdbCastMember[]; crew: TmdbCrewMember[] };
	genres: { id: number; name: string }[];
	collection: { id: number; name: string } | null;
	companies: { id: number; name: string }[];
}

// Use append_to_response=credits to fetch details + credits in a single TMDB call per title.
// Halves TMDB calls compared to separate /credits requests.
async function fetchMovieDetailsWithCredits(tmdbId: number): Promise<TmdbMovieDetails> {
	return fetchTmdb(`/movie/${tmdbId}`, { append_to_response: "credits" });
}

async function fetchTvDetailsWithCredits(tmdbId: number): Promise<{
	name: string;
	genres: { id: number; name: string }[];
	credits?: { cast: TmdbCastMember[]; crew: TmdbCrewMember[] };
}> {
	return fetchTmdb(`/tv/${tmdbId}`, { append_to_response: "credits" });
}

export async function POST(request: NextRequest) {
	let body: { titleIds?: unknown };
	try {
		body = (await request.json()) as { titleIds?: unknown };
	} catch {
		return NextResponse.json({ patterns: [] });
	}

	if (!Array.isArray(body.titleIds) || body.titleIds.length === 0) {
		return NextResponse.json({ patterns: [] });
	}

	// Cap input — 30 titles max to bound TMDB fan-out
	const slugs = (body.titleIds as unknown[])
		.filter((s): s is string => typeof s === "string")
		.slice(0, 30);

	// Fetch details + credits for each title in parallel
	const settled = await Promise.allSettled(
		slugs.map(async (slug): Promise<TitleDetails | null> => {
			const parsed = parseSlug(slug);
			if (!parsed) return null;

			if (parsed.type === "movie") {
				const details = await fetchMovieDetailsWithCredits(parsed.tmdbId);
				return {
					slug,
					title: details.title,
					credits: details.credits ?? { cast: [], crew: [] },
					genres: details.genres,
					collection: details.belongs_to_collection
						? { id: details.belongs_to_collection.id, name: details.belongs_to_collection.name }
						: null,
					companies: (details.production_companies ?? []).map((c) => ({ id: c.id, name: c.name })),
				};
			}

			// TV
			const details = await fetchTvDetailsWithCredits(parsed.tmdbId);
			return {
				slug,
				title: details.name,
				credits: details.credits ?? { cast: [], crew: [] },
				genres: details.genres,
				collection: null,
				companies: [],
			};
		}),
	);

	const titles = settled
		.map((r) => (r.status === "fulfilled" ? r.value : null))
		.filter((t): t is TitleDetails => t !== null);

	// Aggregate counts per dimension
	const directors = new Map<number, { name: string; titles: string[] }>();
	const actors = new Map<number, { name: string; titles: string[] }>();
	const genres = new Map<number, { name: string; titles: string[] }>();
	const studios = new Map<number, { name: string; titles: string[] }>();

	for (const t of titles) {
		// Directors: crew with job === "Director"
		for (const member of t.credits.crew) {
			if (member.job === "Director") {
				const entry = directors.get(member.id) ?? { name: member.name, titles: [] };
				if (!entry.titles.includes(t.title)) entry.titles.push(t.title);
				directors.set(member.id, entry);
			}
		}

		// Top-billed actors: cast.order < 5
		for (const member of t.credits.cast) {
			if (member.order < 5) {
				const entry = actors.get(member.id) ?? { name: member.name, titles: [] };
				if (!entry.titles.includes(t.title)) entry.titles.push(t.title);
				actors.set(member.id, entry);
			}
		}

		// Genres
		for (const g of t.genres) {
			const entry = genres.get(g.id) ?? { name: g.name, titles: [] };
			if (!entry.titles.includes(t.title)) entry.titles.push(t.title);
			genres.set(g.id, entry);
		}

		// Studio/collection — collection preferred (tighter signal), company as fallback
		if (t.collection) {
			const entry = studios.get(t.collection.id) ?? { name: t.collection.name, titles: [] };
			if (!entry.titles.includes(t.title)) entry.titles.push(t.title);
			studios.set(t.collection.id, entry);
		} else {
			for (const c of t.companies) {
				const entry = studios.get(c.id) ?? { name: c.name, titles: [] };
				if (!entry.titles.includes(t.title)) entry.titles.push(t.title);
				studios.set(c.id, entry);
			}
		}
	}

	const patterns: DiaryPattern[] = [];

	// Thresholds per spec: director ≥ 3, actor ≥ 3, genre ≥ 4, studio ≥ 2
	for (const [id, { name, titles: sourceTitles }] of directors) {
		if (sourceTitles.length >= 3) {
			patterns.push({ type: "director", id, name, count: sourceTitles.length, sourceTitles });
		}
	}
	for (const [id, { name, titles: sourceTitles }] of actors) {
		if (sourceTitles.length >= 3) {
			patterns.push({ type: "actor", id, name, count: sourceTitles.length, sourceTitles });
		}
	}
	for (const [id, { name, titles: sourceTitles }] of genres) {
		if (sourceTitles.length >= 4) {
			patterns.push({ type: "genre", id, name, count: sourceTitles.length, sourceTitles });
		}
	}
	for (const [id, { name, titles: sourceTitles }] of studios) {
		if (sourceTitles.length >= 2) {
			patterns.push({ type: "studio", id, name, count: sourceTitles.length, sourceTitles });
		}
	}

	// Sort by count desc — highest signal first
	patterns.sort((a, b) => b.count - a.count);

	return NextResponse.json(
		{ patterns },
		{ headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=600" } },
	);
}
