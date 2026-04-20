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
			<div className="mx-auto max-w-[1400px] px-6 py-14 md:px-12">
				<div className="mb-2.5 flex items-center gap-2.5 font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase">
					<span className="text-brand-ink">/06/</span>
					<span>The Waiting Room</span>
				</div>
				<h1 className="font-serif text-5xl font-medium leading-[1.05] text-ink md:text-7xl">
					On your{" "}
					<em className="font-serif-i not-italic text-brand-ink" style={{ fontStyle: "italic" }}>
						shelf.
					</em>
				</h1>
				<div className="mt-16 border-t border-dashed border-rule pt-20 text-center">
					<p className="font-serif text-3xl italic text-ink-dim">
						{fetchFailed ? "Couldn't load your lists." : "No lists found yet."}
					</p>
					<p className="mt-3 font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
						{fetchFailed
							? "Check the MDBList API key in settings"
							: "Create a list on MDBList to get started"}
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

	// Enrich with TMDB — pull runtime + credits (append_to_response) in one request.
	const cards: (MediaCard & {
		runtime?: number | null;
		directors?: { id: number; name: string }[];
	})[] = await Promise.all(
		allItems.map(async (item) => {
			try {
				const data = await fetchTmdb<{
					poster_path: string | null;
					overview: string;
					genres?: { id: number; name: string }[];
					genre_ids?: number[];
					vote_average: number;
					runtime?: number | null;
					episode_run_time?: number[];
					credits?: {
						crew?: { id: number; name: string; job: string }[];
						cast?: { id: number; name: string; order?: number }[];
					};
					created_by?: { id: number; name: string }[];
				}>(`/${item.type}/${item.tmdbId}`, { append_to_response: "credits" }, CACHE_TMDB_LONG);

				const genres = data.genres
					? data.genres.map((g) => g.name)
					: (data.genre_ids ?? []).map((id) => GENRES[id]).filter(Boolean);

				const runtime =
					item.type === "movie"
						? (data.runtime ?? null)
						: data.episode_run_time && data.episode_run_time.length > 0
							? data.episode_run_time[0]
							: null;

				// Movies: crew.job === "Director". TV: created_by (showrunner) is canonical.
				const directors =
					item.type === "movie"
						? (data.credits?.crew ?? [])
								.filter((c) => c.job === "Director")
								.slice(0, 2)
								.map((c) => ({ id: c.id, name: c.name }))
						: (data.created_by ?? []).slice(0, 2).map((c) => ({ id: c.id, name: c.name }));

				return {
					id: slugify(item.type, item.tmdbId),
					title: item.title,
					posterPath: data.poster_path,
					year: item.year,
					mediaType: item.type,
					overview: data.overview ?? "",
					genres,
					score: data.vote_average ? Math.round(data.vote_average * 10) : null,
					runtime,
					directors,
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
					runtime: null,
					directors: [],
				};
			}
		}),
	);

	const totalMinutes = cards.reduce((acc, c) => acc + (c.runtime ?? 0), 0);
	const totalHours = (totalMinutes / 60).toFixed(1);
	const avgScore = (() => {
		const scored = cards.filter((c) => c.score !== null).map((c) => c.score as number);
		if (scored.length === 0) return null;
		return Math.round(scored.reduce((a, b) => a + b, 0) / scored.length);
	})();

	const titlesForAi = allItems.map((item) => ({
		title: item.title,
		year: item.year,
		type: item.type,
	}));

	return (
		<div className="mx-auto max-w-[1400px] px-6 py-14 md:px-12">
			{/* Editorial head — numbered eyebrow + H1 w/ italic brand + meta + right stats */}
			<div className="grid gap-8 border-b border-rule pb-10 md:grid-cols-[1.4fr_1fr] md:items-end md:gap-12">
				<div>
					<div className="mb-3 flex items-center gap-2.5 font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase">
						<span className="text-brand-ink">/06/</span>
						<span>The Waiting Room</span>
					</div>
					<h1
						className="font-serif text-5xl font-medium leading-[1.05] text-ink md:text-7xl"
						style={{ letterSpacing: "-0.02em" }}
					>
						On your{" "}
						<em className="text-brand-ink" style={{ fontStyle: "italic" }}>
							shelf.
						</em>
					</h1>
					<div className="mt-5 font-mono text-[10px] tracking-[0.16em] text-ink-dim uppercase">
						{cards.length} titles · {totalHours} hrs · {userLists.length}{" "}
						{userLists.length === 1 ? "list" : "lists"}
					</div>
				</div>

				<div className="grid grid-cols-3 gap-6 md:gap-10 md:justify-self-end">
					<div>
						<div className="font-mono text-[9px] tracking-[0.2em] text-ink-faint uppercase">
							Queued
						</div>
						<div className="mt-1.5 font-serif text-4xl font-medium text-ink md:text-5xl">
							{cards.length}
						</div>
					</div>
					<div>
						<div className="font-mono text-[9px] tracking-[0.2em] text-ink-faint uppercase">
							Hours
						</div>
						<div className="mt-1.5 font-serif text-4xl font-medium text-ink md:text-5xl">
							{totalHours}
						</div>
					</div>
					<div>
						<div className="font-mono text-[9px] tracking-[0.2em] text-ink-faint uppercase">
							Avg · CV
						</div>
						<div className="mt-1.5 font-serif text-4xl font-medium text-brand-ink md:text-5xl">
							{avgScore ?? "—"}
						</div>
					</div>
				</div>
			</div>

			<WatchlistContent cards={cards} titlesForAi={titlesForAi} />
		</div>
	);
}
