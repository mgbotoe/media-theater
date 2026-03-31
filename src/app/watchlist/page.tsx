import { AlertCircle, Bookmark } from "lucide-react";
import type { Metadata } from "next";
import { CACHE_TMDB_LONG } from "@/lib/config";
import { GENRES } from "@/lib/constants";
import { getListItems, getUserLists } from "@/lib/mdblist";
import { fetchTmdb } from "@/lib/tmdb";
import { slugify } from "@/lib/utils";
import type { MediaCard } from "@/types/media";
import { WatchlistContent } from "./watchlist-content";

export const metadata: Metadata = {
	title: "Watchlist",
	description: "Your saved movies and TV shows",
};

export const revalidate = 43200; // 12 hours

export default async function WatchlistPage() {
	const userLists = await getUserLists();
	const fetchFailed = userLists === null;

	if (fetchFailed || !userLists || userLists.length === 0) {
		return (
			<div className="mx-auto max-w-[1400px] px-4 py-8 md:px-12">
				<div className="mb-8 flex items-center gap-3">
					<div
						className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-gold/10"
						style={{ boxShadow: "0 0 20px rgba(224,146,46,0.1)" }}
					>
						<Bookmark className="h-5 w-5 text-accent-gold" />
					</div>
					<h1 className="font-heading text-2xl font-bold text-text-primary md:text-3xl">
						My Watchlist
					</h1>
				</div>
				<div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
					<div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-red/10">
						<AlertCircle className="h-8 w-8 text-accent-red" />
					</div>
					<h2 className="font-heading text-xl font-bold text-text-primary">
						{fetchFailed ? "Couldn't load lists" : "No lists found"}
					</h2>
					<p className="max-w-md text-sm text-text-secondary">
						{fetchFailed
							? "We had trouble connecting to MDBList. Check your API key in settings."
							: "Create a list on MDBList to get started."}
					</p>
				</div>
			</div>
		);
	}

	// Fetch items from ALL lists in parallel
	const allListItems = await Promise.all(
		userLists.map(async (list) => {
			const items = await getListItems(list.id, { limit: 30 }).catch(() => null);
			return {
				listName: list.name,
				listId: list.id,
				items: (items || []).filter((item) => item.ids.tmdb !== null),
			};
		}),
	);

	// Sample evenly across lists for diversity (max 5 per list, then fill remaining)
	const MAX_TOTAL = 40;
	const perList = Math.max(3, Math.floor(MAX_TOTAL / allListItems.length));
	const seen = new Set<string>();
	const allItems: {
		title: string;
		year: number | null;
		type: "movie" | "tv";
		tmdbId: number;
	}[] = [];

	// First pass: take up to `perList` from each list
	for (const list of allListItems) {
		let count = 0;
		for (const item of list.items) {
			if (count >= perList) break;
			const type = item.mediatype === "show" ? ("tv" as const) : ("movie" as const);
			const key = slugify(type, item.ids.tmdb!);
			if (!seen.has(key)) {
				seen.add(key);
				allItems.push({
					title: item.title,
					year: item.release_year,
					type,
					tmdbId: item.ids.tmdb!,
				});
				count++;
			}
		}
	}

	// Second pass: fill remaining slots from any list
	if (allItems.length < MAX_TOTAL) {
		for (const list of allListItems) {
			for (const item of list.items) {
				if (allItems.length >= MAX_TOTAL) break;
				const type = item.mediatype === "show" ? ("tv" as const) : ("movie" as const);
				const key = slugify(type, item.ids.tmdb!);
				if (!seen.has(key)) {
					seen.add(key);
					allItems.push({
						title: item.title,
						year: item.release_year,
						type,
						tmdbId: item.ids.tmdb!,
					});
				}
			}
		}
	}

	// Enrich with TMDB
	const cards: MediaCard[] = await Promise.all(
		allItems.map(async (item) => {
			try {
				const data = await fetchTmdb<{
					poster_path: string | null;
					overview: string;
					genres?: { id: number; name: string }[];
					genre_ids?: number[];
					vote_average: number;
				}>(`/${item.type}/${item.tmdbId}`, undefined, CACHE_TMDB_LONG);

				const genres = data.genres
					? data.genres.map((g) => g.name)
					: (data.genre_ids ?? []).map((id) => GENRES[id]).filter(Boolean);

				return {
					id: slugify(item.type, item.tmdbId),
					title: item.title,
					posterPath: data.poster_path,
					year: item.year,
					mediaType: item.type,
					overview: data.overview ?? "",
					genres,
					score: data.vote_average ? Math.round(data.vote_average * 10) : null,
				};
			} catch {
				return {
					id: slugify(item.type, item.tmdbId),
					title: item.title,
					posterPath: null,
					year: item.year,
					mediaType: item.type,
					overview: "",
					genres: [],
					score: null,
				};
			}
		}),
	);

	const titlesForAi = allItems.map((item) => ({
		title: item.title,
		year: item.year,
		type: item.type,
	}));

	return (
		<div className="mx-auto max-w-[1400px] px-4 py-8 md:px-12">
			<div className="mb-8 flex items-center gap-3">
				<div
					className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-gold/10"
					style={{ boxShadow: "0 0 20px rgba(224,146,46,0.1)" }}
				>
					<Bookmark className="h-5 w-5 text-accent-gold" />
				</div>
				<h1 className="font-heading text-2xl font-bold text-text-primary md:text-3xl">
					My Watchlist
				</h1>
				<span className="rounded-full border border-white/[0.06] bg-white/[0.03] px-3 py-0.5 text-xs text-text-muted">
					{cards.length} titles across {userLists.length} lists
				</span>
			</div>

			<WatchlistContent cards={cards} titlesForAi={titlesForAi} />
		</div>
	);
}
