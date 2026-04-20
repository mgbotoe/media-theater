"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { tmdbPosterUrl } from "@/lib/constants";
import { useAddToWatchlist } from "@/lib/hooks/use-add-to-watchlist";
import { useAuth } from "@/lib/hooks/use-auth";
import { useDiary } from "@/lib/hooks/use-diary";
import { parseSlug } from "@/lib/utils";
import type { PersonCredit } from "@/types/media";

interface KnownForGridProps {
	items: PersonCredit[];
}

/**
 * Editorial poster grid for Known For — each card shows watched state inline
 * so you can see at a glance which must-sees you still need to catch up on.
 */
export function KnownForGrid({ items }: KnownForGridProps) {
	const { entries } = useDiary();
	const { isAuthenticated, isDemo } = useAuth();
	const { add, loading } = useAddToWatchlist();
	const [confirmation, setConfirmation] = useState<string | null>(null);
	const [addError, setAddError] = useState<string | null>(null);

	const watchedIndex = useMemo(() => {
		const map = new Map<string, { rating: string; watchedAt: string }>();
		for (const e of entries) {
			if (!e.titleId || e.deletedAt) continue;
			const prev = map.get(e.titleId);
			if (!prev || (e.rating && !prev.rating) || (e.watchedAt && e.watchedAt < prev.watchedAt)) {
				map.set(e.titleId, { rating: e.rating, watchedAt: e.watchedAt });
			}
		}
		return map;
	}, [entries]);

	// Items the user has not yet watched — same signal as the "Not yet seen" ribbon in the grid.
	// mediaType comes directly from PersonCredit (extends MediaCard), so no slug parsing needed for the filter.
	const unseenWatchlistItems = useMemo(() => {
		return items
			.filter((item) => !watchedIndex.has(item.id))
			.flatMap((item) => {
				const parsed = parseSlug(item.id);
				if (!parsed) return [];
				return [{ tmdbId: parsed.tmdbId, mediaType: item.mediaType }];
			});
	}, [items, watchedIndex]);

	const handleAddAll = useCallback(async () => {
		setAddError(null);
		setConfirmation(null);
		const result = await add(unseenWatchlistItems);
		if (!result) {
			setAddError("Failed to add to watchlist");
			return;
		}
		const count = result.added.movies + result.added.shows;
		setConfirmation(count > 0 ? `Added ${count} to watchlist` : "Already in watchlist");
		setTimeout(() => setConfirmation(null), 3000);
	}, [add, unseenWatchlistItems]);

	// Only show the button for authenticated non-demo users with unseen items.
	const showButton = isAuthenticated && !isDemo && unseenWatchlistItems.length > 0;

	return (
		<>
			{showButton && (
				<div className="mb-4 flex items-center gap-4">
					<Button variant="ghost" size="sm" disabled={loading} onClick={handleAddAll}>
						{loading ? "Adding..." : `Add ${unseenWatchlistItems.length} unseen to watchlist →`}
					</Button>
					{confirmation && (
						<span className="font-mono text-[11px] tracking-[0.14em] text-brand-ink uppercase">
							{confirmation} ✓
						</span>
					)}
					{addError && (
						<span className="font-mono text-[11px] tracking-[0.14em] text-ink-dim uppercase">
							{addError}
						</span>
					)}
				</div>
			)}
			<div className="relative">
				{/* Left + right fade gradients hint that content extends past the viewport */}
				<div
					className="pointer-events-none absolute inset-y-0 left-0 z-[1] w-10 md:-left-12 md:w-16"
					style={{
						background: "linear-gradient(to right, var(--background) 0%, transparent 100%)",
					}}
				/>
				<div
					className="pointer-events-none absolute inset-y-0 right-0 z-[1] w-10 md:-right-12 md:w-16"
					style={{
						background: "linear-gradient(to left, var(--background) 0%, transparent 100%)",
					}}
				/>

				<div
					className="scrollbar-hide -mx-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-2 md:-mx-12 md:gap-5 md:px-12"
					style={{ scrollPaddingLeft: "1.5rem" }}
				>
					{items.map((item, i) => {
						const watched = watchedIndex.get(item.id) ?? null;
						return (
							<Link
								key={`known-${item.id}`}
								href={`/title/${item.id}`}
								className="group w-[150px] flex-shrink-0 snap-start sm:w-[170px] md:w-[200px]"
								style={{ animation: `fadeUp 0.4s ease-out ${0.05 + i * 0.05}s backwards` }}
							>
								<div
									className={`relative aspect-[2/3] overflow-hidden border bg-panel transition-all group-hover:-translate-y-1 ${
										watched
											? "border-brand/50 group-hover:border-brand"
											: "border-rule group-hover:border-brand"
									}`}
								>
									{item.posterPath ? (
										<Image
											src={tmdbPosterUrl(item.posterPath, "md")!}
											alt={item.title}
											fill
											sizes="(min-width: 768px) 220px, 50vw"
											className={`object-cover transition-all duration-500 group-hover:scale-[1.03] ${
												watched ? "" : "grayscale-[0.35]"
											}`}
										/>
									) : (
										<div className="flex h-full w-full items-center justify-center font-serif text-2xl text-ink-faint">
											{item.title.slice(0, 2)}
										</div>
									)}

									{/* Watched badge — top-left ribbon */}
									{watched && (
										<div className="absolute top-0 left-0 border-r border-b border-rule bg-[rgba(11,11,13,0.85)] px-2.5 py-1 font-mono text-[9px] tracking-[0.2em] text-brand uppercase backdrop-blur-sm">
											<span>★ Seen</span>
											{watched.rating && <span className="ml-1.5 text-ink">{watched.rating}</span>}
										</div>
									)}

									{/* Unseen hint — bottom ribbon */}
									{!watched && (
										<div className="absolute right-0 bottom-0 left-0 bg-gradient-to-t from-[rgba(11,11,13,0.85)] to-transparent px-2.5 pt-4 pb-2 font-mono text-[9px] tracking-[0.2em] text-ink-dim uppercase">
											Not yet seen
										</div>
									)}

									{/* CV score — top-right */}
									{item.score !== null && item.score > 0 && (
										<div className="absolute top-2 right-2 border border-rule bg-[rgba(11,11,13,0.85)] px-2 py-0.5 font-mono text-[11px] text-brand-ink tabular-nums backdrop-blur-sm">
											{item.score}
										</div>
									)}
								</div>

								<h4
									className={`mt-3 line-clamp-2 font-serif text-base font-medium leading-tight group-hover:text-brand-ink ${
										watched ? "text-ink" : "text-ink-dim"
									}`}
								>
									{item.title}
								</h4>
								{item.role && (
									<p className="mt-1 line-clamp-1 font-serif text-[13px] italic text-ink-dim">
										as {item.role}
									</p>
								)}
								{item.year && (
									<p className="mt-1 font-mono text-[9px] tracking-[0.18em] text-ink-faint uppercase">
										{item.year}
									</p>
								)}
							</Link>
						);
					})}
				</div>
			</div>
		</>
	);
}
