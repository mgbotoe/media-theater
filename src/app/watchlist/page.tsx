import { AlertCircle, Bookmark, List } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { NewBadge } from "@/components/media/new-badge";
import { PosterFallback } from "@/components/media/poster-fallback";
import { tmdbPosterUrl, tmdbProfileUrl } from "@/lib/constants";
import { getListItems, getUserLists } from "@/lib/mdblist";
import { getMovieWatchProviders, getTitlePoster, getTvWatchProviders } from "@/lib/tmdb";
import { slugify } from "@/lib/utils";
import { WatchlistTracker } from "./watchlist-tracker";

export const metadata: Metadata = {
	title: "Watchlist",
	description: "Your saved movies and TV shows",
};

export const dynamic = "force-dynamic";

interface WatchlistCard {
	id: string;
	title: string;
	posterPath: string | null;
	year: number | null;
	mediaType: "movie" | "tv";
	providers: { name: string; logo_path: string }[];
}

export default async function WatchlistPage({
	searchParams,
}: {
	searchParams: Promise<{ list?: string }>;
}) {
	const { list: listIdParam } = await searchParams;
	const userLists = await getUserLists();
	const fetchFailed = userLists === null;

	// Pick active list (default to first list)
	const activeListId = listIdParam ? Number(listIdParam) : userLists?.[0]?.id;
	const activeList = userLists?.find((l) => l.id === activeListId);

	// Fetch items from active list
	const listItems = activeListId ? await getListItems(activeListId, { limit: 30 }) : null;

	const items = (listItems || []).filter((item) => item.ids.tmdb !== null);

	// Enrich with posters + providers
	const cards: WatchlistCard[] = await Promise.all(
		items.slice(0, 30).map(async (item) => {
			const type = item.mediatype === "show" ? ("tv" as const) : ("movie" as const);
			const tmdbId = item.ids.tmdb!;

			const [posterPath, providersData] = await Promise.all([
				getTitlePoster(type, tmdbId).catch(() => null),
				(type === "movie" ? getMovieWatchProviders(tmdbId) : getTvWatchProviders(tmdbId)).catch(
					() => null,
				),
			]);

			const usProviders = providersData?.results?.US;
			const streamProviders = usProviders?.flatrate ?? [];

			return {
				id: slugify(type, tmdbId),
				title: item.title,
				posterPath,
				year: item.release_year,
				mediaType: type,
				providers: streamProviders.slice(0, 3).map((p) => ({
					name: p.provider_name,
					logo_path: p.logo_path,
				})),
			};
		}),
	);

	return (
		<div className="mx-auto max-w-7xl px-4 py-6 md:px-8">
			<div className="mb-6 flex items-center gap-3">
				<Bookmark className="h-6 w-6 text-accent-gold" />
				<h1 className="font-heading text-2xl font-bold text-text-primary">My Lists</h1>
			</div>

			{fetchFailed ? (
				<div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
					<AlertCircle className="h-12 w-12 text-accent-red" />
					<h2 className="font-heading text-xl font-bold text-text-primary">
						Couldn&apos;t load lists
					</h2>
					<p className="max-w-md text-text-secondary">
						We had trouble connecting to MDBList. Check your API key or try again later.
					</p>
				</div>
			) : (
				<>
					{/* List selector */}
					{userLists && userLists.length > 0 && (
						<div className="mb-6 flex flex-wrap gap-2">
							{userLists.map((lst) => (
								<Link
									key={lst.id}
									href={`/watchlist?list=${lst.id}`}
									className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
										lst.id === activeListId
											? "border-accent-purple bg-accent-purple/10 text-accent-purple"
											: "border-border text-text-secondary hover:border-border-hover hover:text-text-primary"
									}`}
								>
									<List className="h-3 w-3" />
									{lst.name}
									<span className="text-text-muted">({lst.items})</span>
								</Link>
							))}
						</div>
					)}

					{/* Active list title */}
					{activeList && (
						<p className="mb-4 text-sm text-text-muted">
							Showing {cards.length} of {activeList.items} titles from &ldquo;{activeList.name}
							&rdquo;
						</p>
					)}

					{/* Cards grid */}
					{cards.length > 0 ? (
						<WatchlistTracker listId={activeListId!} titleIds={cards.map((c) => c.id)}>
							<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
								{cards.map((card) => {
									const posterUrl = tmdbPosterUrl(card.posterPath, "md");
									return (
										<Link
											key={card.id}
											href={`/title/${card.id}`}
											className="group flex flex-col gap-2"
										>
											<div className="relative aspect-[2/3] overflow-hidden rounded-lg shadow-poster transition-transform duration-200 group-hover:scale-[1.03]">
												{posterUrl ? (
													<Image
														src={posterUrl}
														alt={card.title}
														fill
														sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 200px"
														className="object-cover"
													/>
												) : (
													<PosterFallback title={card.title} />
												)}
											</div>
											<div className="space-y-1 px-0.5">
												<p className="line-clamp-2 text-sm font-medium leading-tight text-text-primary transition-colors group-hover:text-accent-red">
													{card.title}
												</p>
												{card.year && <p className="text-xs text-text-muted">{card.year}</p>}
												{card.providers.length > 0 && (
													<div className="flex items-center gap-1">
														{card.providers.map((p) => (
															<Image
																key={p.name}
																src={tmdbProfileUrl(p.logo_path, "sm")!}
																alt={p.name}
																width={20}
																height={20}
																className="rounded-sm"
																title={p.name}
															/>
														))}
													</div>
												)}
											</div>
										</Link>
									);
								})}
							</div>
						</WatchlistTracker>
					) : (
						<div className="flex min-h-[30vh] flex-col items-center justify-center gap-3 text-center">
							<Bookmark className="h-12 w-12 text-text-muted" />
							<h2 className="font-heading text-xl font-bold text-text-primary">
								This list is empty
							</h2>
						</div>
					)}
				</>
			)}
		</div>
	);
}
