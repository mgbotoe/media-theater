"use client";

import { Film, Tv } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { PosterFallback } from "@/components/media/poster-fallback";
import { WatchedBadge } from "@/components/media/watched-badge";
import { tmdbPosterUrl } from "@/lib/constants";
import type { PersonCredit } from "@/types/media";

type FilterType = "all" | "movie" | "tv";
type CreditFilter = "all" | "cast" | "crew";
type SortBy = "popularity" | "year" | "score";

interface PersonFilmographyProps {
	castCredits: PersonCredit[];
	crewCredits: PersonCredit[];
}

export function PersonFilmography({ castCredits, crewCredits }: PersonFilmographyProps) {
	const [typeFilter, setTypeFilter] = useState<FilterType>("all");
	const [creditFilter, setCreditFilter] = useState<CreditFilter>("all");
	const [sortBy, setSortBy] = useState<SortBy>("popularity");

	const allCredits = useMemo(() => {
		// Merge, dedup by id (prefer cast over crew)
		const map = new Map<string, PersonCredit>();
		for (const c of castCredits) map.set(c.id, c);
		for (const c of crewCredits) {
			if (!map.has(c.id)) map.set(c.id, c);
		}
		return Array.from(map.values());
	}, [castCredits, crewCredits]);

	const filtered = useMemo(() => {
		let items: PersonCredit[];

		if (creditFilter === "cast") {
			items = [...castCredits];
		} else if (creditFilter === "crew") {
			items = [...crewCredits];
		} else {
			items = [...allCredits];
		}

		if (typeFilter === "movie") {
			items = items.filter((c) => c.mediaType === "movie");
		} else if (typeFilter === "tv") {
			items = items.filter((c) => c.mediaType === "tv");
		}

		if (sortBy === "year") {
			items.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
		} else if (sortBy === "score") {
			items.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
		}
		// "popularity" — keeps the original server order (sorted by TMDB popularity)

		return items;
	}, [allCredits, castCredits, crewCredits, typeFilter, creditFilter, sortBy]);

	const movieCount = allCredits.filter((c) => c.mediaType === "movie").length;
	const tvCount = allCredits.filter((c) => c.mediaType === "tv").length;

	return (
		<div>
			<div className="mb-5 flex flex-wrap items-center justify-between gap-3">
				<h2 className="font-heading text-xl font-semibold text-text-primary">
					Filmography ({filtered.length})
				</h2>

				<div className="flex flex-wrap gap-2">
					{/* Type filter */}
					<div className="flex rounded-lg border border-white/[0.06] bg-white/[0.03]">
						<FilterButton active={typeFilter === "all"} onClick={() => setTypeFilter("all")}>
							All
						</FilterButton>
						<FilterButton active={typeFilter === "movie"} onClick={() => setTypeFilter("movie")}>
							Movies ({movieCount})
						</FilterButton>
						<FilterButton active={typeFilter === "tv"} onClick={() => setTypeFilter("tv")}>
							TV ({tvCount})
						</FilterButton>
					</div>

					{/* Credit type filter */}
					{crewCredits.length > 0 && (
						<div className="flex rounded-lg border border-white/[0.06] bg-white/[0.03]">
							<FilterButton active={creditFilter === "all"} onClick={() => setCreditFilter("all")}>
								All
							</FilterButton>
							<FilterButton
								active={creditFilter === "cast"}
								onClick={() => setCreditFilter("cast")}
							>
								Cast
							</FilterButton>
							<FilterButton
								active={creditFilter === "crew"}
								onClick={() => setCreditFilter("crew")}
							>
								Crew
							</FilterButton>
						</div>
					)}

					{/* Sort */}
					<select
						value={sortBy}
						onChange={(e) => setSortBy(e.target.value as SortBy)}
						className="rounded-lg border border-white/[0.06] bg-white/[0.03] px-3 py-1.5 text-xs text-text-secondary"
					>
						<option value="popularity">Popular</option>
						<option value="year">Newest</option>
						<option value="score">Top Rated</option>
					</select>
				</div>
			</div>

			{filtered.length === 0 ? (
				<p className="py-8 text-center text-sm text-text-muted">No credits match your filters.</p>
			) : (
				<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
					{filtered.map((item) => (
						<CreditCard
							key={`${item.id}-${item.creditType}`}
							item={item}
							watched={watchedIds.has(item.id)}
						/>
					))}
				</div>
			)}
		</div>
	);
}

function FilterButton({
	active,
	onClick,
	children,
}: {
	active: boolean;
	onClick: () => void;
	children: React.ReactNode;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			className={`px-3 py-1.5 text-xs font-medium transition-colors ${
				active
					? "bg-accent-purple/15 text-accent-purple"
					: "text-text-muted hover:text-text-secondary"
			}`}
		>
			{children}
		</button>
	);
}

function CreditCard({ item, watched }: { item: PersonCredit; watched: boolean }) {
	const posterUrl = tmdbPosterUrl(item.posterPath, "md");

	return (
		<Link href={`/title/${item.id}`} className="group cursor-pointer">
			<div className="relative overflow-hidden rounded-xl transition-all duration-[350ms] ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.03] group-hover:shadow-[0_14px_36px_rgba(0,0,0,0.5),0_0_16px_var(--accent-purple-glow)]">
				{posterUrl ? (
					<Image
						src={posterUrl}
						alt={item.title}
						width={342}
						height={513}
						className="aspect-[2/3] w-full object-cover"
					/>
				) : (
					<div className="aspect-[2/3]">
						<PosterFallback title={item.title} />
					</div>
				)}

				<div className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-black/50 backdrop-blur-sm">
					{item.mediaType === "tv" ? (
						<Tv className="h-2.5 w-2.5 text-accent-teal" />
					) : (
						<Film className="h-2.5 w-2.5 text-accent-gold" />
					)}
				</div>

				{item.score !== null && item.score > 0 && (
					<div className="absolute bottom-2 left-2 rounded-md border border-[rgba(52,209,191,0.2)] bg-black/50 px-2 py-0.5 font-heading text-xs font-bold text-accent-teal backdrop-blur-lg">
						{item.score}
					</div>
				)}

				{/* Crew badge */}
				{item.creditType === "crew" && item.role && (
					<div className="absolute top-2 left-2 rounded-md bg-accent-purple/80 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
						{item.role}
					</div>
				)}

				{/* Watched indicator */}
				{watched && (
					<div className="absolute bottom-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-accent-teal shadow-sm">
						<Check className="h-3 w-3 text-white" />
					</div>
				)}
			</div>

			<h4 className="mt-2.5 line-clamp-2 text-[13px] font-medium leading-[1.3] text-text-primary transition-colors duration-200 group-hover:text-accent-red">
				{item.title}
			</h4>
			{item.creditType === "cast" && item.role && (
				<span className="mt-0.5 block text-[11px] italic text-text-muted">as {item.role}</span>
			)}
			{item.year && <span className="mt-0.5 block text-[11px] text-text-muted">{item.year}</span>}
		</Link>
	);
}
