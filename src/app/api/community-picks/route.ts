import { NextResponse } from "next/server";
import { movieToCard, tvToCard } from "@/lib/converters";
import { getListItems, getTopLists } from "@/lib/mdblist";
import { getTitlePoster } from "@/lib/tmdb";
import { slugify } from "@/lib/utils";
import type { MediaCard } from "@/types/media";

export async function GET() {
	try {
		const topLists = await getTopLists(10);
		if (!topLists || topLists.length === 0) {
			return NextResponse.json({ cards: [] });
		}

		// Fetch items from top lists and count cross-list appearances
		const titleAppearances = new Map<
			string,
			{ count: number; title: string; tmdbId: number; type: "movie" | "tv" }
		>();

		const listResults = await Promise.all(
			topLists.slice(0, 8).map((list) => getListItems(list.id, { limit: 20 })),
		);

		for (const items of listResults) {
			if (!items) continue;
			for (const item of items) {
				if (!item.ids.tmdb) continue;
				const type = item.mediatype === "show" ? ("tv" as const) : ("movie" as const);
				const key = slugify(type, item.ids.tmdb);
				const existing = titleAppearances.get(key);
				if (existing) {
					existing.count++;
				} else {
					titleAppearances.set(key, {
						count: 1,
						title: item.title,
						tmdbId: item.ids.tmdb,
						type,
					});
				}
			}
		}

		// Filter to titles appearing on 2+ lists, sorted by count
		const popular = Array.from(titleAppearances.values())
			.filter((t) => t.count >= 2)
			.sort((a, b) => b.count - a.count)
			.slice(0, 20);

		// Fetch posters for top picks
		const cards: MediaCard[] = await Promise.all(
			popular.map(async (item) => {
				const posterPath = await getTitlePoster(item.type, item.tmdbId).catch(() => null);
				return {
					id: slugify(item.type, item.tmdbId),
					title: item.title,
					posterPath,
					year: null,
					mediaType: item.type,
					score: null,
					genres: [],
				};
			}),
		);

		return NextResponse.json(
			{ cards },
			{ headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600" } },
		);
	} catch {
		return NextResponse.json(
			{ cards: [] },
			{ headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30" } },
		);
	}
}
