"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { tmdbPosterUrl } from "@/lib/constants";
import { useDiary } from "@/lib/hooks/use-diary";
import type { PersonCredit } from "@/types/media";

type FilterType = "all" | "movie" | "tv";
type CreditFilter = "all" | "cast" | "crew";
type SortBy = "popularity" | "year" | "score";

interface PersonFilmographyProps {
	castCredits: PersonCredit[];
	crewCredits: PersonCredit[];
}

const INITIAL_VISIBLE = 24;

export function PersonFilmography({ castCredits, crewCredits }: PersonFilmographyProps) {
	const [typeFilter, setTypeFilter] = useState<FilterType>("all");
	const [creditFilter, setCreditFilter] = useState<CreditFilter>("all");
	const [sortBy, setSortBy] = useState<SortBy>("popularity");
	const [showAll, setShowAll] = useState(false);
	const [onlyWatched, setOnlyWatched] = useState(false);

	const { entries } = useDiary();
	const watchedIndex = useMemo(() => {
		const map = new Map<string, { rating: string; watchedAt: string }>();
		for (const e of entries) {
			if (!e.titleId || e.deletedAt) continue;
			const prev = map.get(e.titleId);
			// Prefer the entry with the highest rating, then earliest watchedAt
			if (!prev || (e.rating && !prev.rating) || (e.watchedAt && e.watchedAt < prev.watchedAt)) {
				map.set(e.titleId, { rating: e.rating, watchedAt: e.watchedAt });
			}
		}
		return map;
	}, [entries]);

	const allCredits = useMemo(() => {
		const map = new Map<string, PersonCredit>();
		for (const c of castCredits) map.set(c.id, c);
		for (const c of crewCredits) {
			if (!map.has(c.id)) map.set(c.id, c);
		}
		return Array.from(map.values());
	}, [castCredits, crewCredits]);

	const filtered = useMemo(() => {
		let items: PersonCredit[];
		if (creditFilter === "cast") items = [...castCredits];
		else if (creditFilter === "crew") items = [...crewCredits];
		else items = [...allCredits];

		if (typeFilter === "movie") items = items.filter((c) => c.mediaType === "movie");
		else if (typeFilter === "tv") items = items.filter((c) => c.mediaType === "tv");

		if (onlyWatched) items = items.filter((c) => watchedIndex.has(c.id));

		if (sortBy === "year") items.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
		else if (sortBy === "score") items.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

		return items;
	}, [
		allCredits,
		castCredits,
		crewCredits,
		typeFilter,
		creditFilter,
		sortBy,
		onlyWatched,
		watchedIndex,
	]);

	const watchedCount = useMemo(
		() => allCredits.filter((c) => watchedIndex.has(c.id)).length,
		[allCredits, watchedIndex],
	);

	const movieCount = allCredits.filter((c) => c.mediaType === "movie").length;
	const tvCount = allCredits.filter((c) => c.mediaType === "tv").length;

	const visible = showAll ? filtered : filtered.slice(0, INITIAL_VISIBLE);

	return (
		<div>
			{/* Filter pill groups */}
			<div className="mb-8 flex flex-wrap items-center gap-2 md:gap-3">
				<PillGroup
					options={[
						["all", "Everything"],
						["movie", `Films · ${movieCount}`],
						["tv", `TV · ${tvCount}`],
					]}
					value={typeFilter}
					onChange={(v) => setTypeFilter(v as FilterType)}
				/>

				{crewCredits.length > 0 && (
					<PillGroup
						options={[
							["all", "Cast + Crew"],
							["cast", "Acted"],
							["crew", "Directed · Wrote"],
						]}
						value={creditFilter}
						onChange={(v) => setCreditFilter(v as CreditFilter)}
					/>
				)}

				{watchedCount > 0 && (
					<button
						type="button"
						onClick={() => setOnlyWatched((v) => !v)}
						className={`border px-3.5 py-2 font-mono text-[10px] tracking-[0.2em] uppercase transition-all ${
							onlyWatched
								? "border-brand bg-brand text-background"
								: "border-rule text-ink-dim hover:border-ink-dim hover:text-ink"
						}`}
					>
						★ Seen · {watchedCount}
					</button>
				)}

				<div className="flex-1" />

				<PillGroup
					options={[
						["popularity", "Popular"],
						["year", "Newest"],
						["score", "Top rated"],
					]}
					value={sortBy}
					onChange={(v) => setSortBy(v as SortBy)}
				/>
			</div>

			{filtered.length === 0 ? (
				<div className="mt-10 border-t border-dashed border-rule pt-16 text-center">
					<p className="font-serif text-2xl italic text-ink-dim">No credits match these filters.</p>
				</div>
			) : (
				<>
					<div className="flex flex-col gap-2">
						{visible.map((item, i) => (
							<FilmographyRow
								key={`${item.id}-${item.creditType}`}
								item={item}
								index={i}
								watched={watchedIndex.get(item.id) ?? null}
							/>
						))}
					</div>

					{filtered.length > INITIAL_VISIBLE && !showAll && (
						<div className="mt-10 flex justify-center border-t border-rule pt-8">
							<button
								type="button"
								onClick={() => setShowAll(true)}
								className="border border-rule bg-transparent px-5 py-2.5 font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase transition-colors hover:border-brand hover:text-brand-ink"
							>
								Show all {filtered.length} ↓
							</button>
						</div>
					)}
				</>
			)}
		</div>
	);
}

function PillGroup({
	options,
	value,
	onChange,
}: {
	options: [string, string][];
	value: string;
	onChange: (v: string) => void;
}) {
	return (
		<div className="flex">
			{options.map(([id, label], i) => (
				<button
					key={id}
					type="button"
					onClick={() => onChange(id)}
					className={`border px-3.5 py-2 font-mono text-[10px] tracking-[0.2em] uppercase transition-all ${
						value === id
							? "border-brand bg-brand text-background"
							: "border-rule text-ink-dim hover:border-ink-dim hover:text-ink"
					} ${i > 0 ? "-ml-px" : ""}`}
				>
					{label}
				</button>
			))}
		</div>
	);
}

/**
 * Editorial filmography row — canonical row pattern per component-patterns.md.
 * NN + poster + title + mono meta + role/character + CV score.
 */
function FilmographyRow({
	item,
	index,
	watched,
}: {
	item: PersonCredit;
	index: number;
	watched: { rating: string; watchedAt: string } | null;
}) {
	const posterUrl = tmdbPosterUrl(item.posterPath, "sm");
	const meta = [
		item.year,
		item.mediaType === "tv" ? "TV" : "Film",
		item.creditType === "crew" && item.role ? item.role.toUpperCase() : null,
	]
		.filter(Boolean)
		.join(" · ");

	return (
		<Link
			href={`/title/${item.id}`}
			className={`group grid grid-cols-[auto_54px_1fr_auto] items-center gap-4 border-l-2 bg-panel px-5 py-4 transition-all hover:bg-panel-2 hover:pl-[calc(1.25rem+10px)] md:grid-cols-[auto_54px_1fr_auto_auto] md:gap-5 ${
				watched ? "border-brand/50 hover:border-brand" : "border-rule hover:border-brand"
			}`}
			style={{ animation: `fadeUp 0.35s ease-out ${Math.min(index * 0.02, 0.4)}s backwards` }}
		>
			<span className="font-mono text-[11px] tracking-[0.15em] text-ink-faint tabular-nums">
				{String(index + 1).padStart(2, "0")}
			</span>

			<div className="relative h-[81px] w-[54px] flex-shrink-0 overflow-hidden border border-rule bg-panel-2">
				{posterUrl ? (
					<Image
						src={posterUrl}
						alt={item.title}
						fill
						sizes="54px"
						className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
					/>
				) : (
					<div className="flex h-full w-full items-center justify-center font-serif text-sm text-ink-faint">
						{item.title.slice(0, 2)}
					</div>
				)}
			</div>

			<div className="min-w-0">
				<div className="truncate font-serif text-lg font-medium leading-tight text-ink group-hover:text-brand-ink md:text-xl">
					{item.title}
				</div>
				{meta && (
					<div className="mt-1 font-mono text-[10px] tracking-[0.15em] text-ink-faint uppercase">
						{meta}
					</div>
				)}
				{item.creditType === "cast" && item.role && (
					<div className="mt-1 line-clamp-1 font-serif text-sm italic text-ink-dim">
						as {item.role}
					</div>
				)}
			</div>

			<div className="hidden flex-col items-end gap-1.5 md:flex">
				{item.score !== null && item.score > 0 && (
					<div className="flex flex-col items-end">
						<div className="font-mono text-[9px] tracking-[0.2em] text-ink-faint uppercase">CV</div>
						<div className="mt-0.5 font-serif text-2xl font-medium text-brand-ink tabular-nums md:text-3xl">
							{item.score}
						</div>
					</div>
				)}
				{watched && (
					<div className="flex items-baseline gap-1 font-mono text-[10px] tracking-[0.15em] text-brand uppercase">
						<span>★</span>
						{watched.rating && <span className="text-ink">{watched.rating}</span>}
						{watched.watchedAt && (
							<span className="text-ink-faint">· {watched.watchedAt.slice(0, 4)}</span>
						)}
					</div>
				)}
			</div>

			<span className="font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase transition-colors group-hover:text-brand-ink">
				{watched ? "Revisit →" : "Open →"}
			</span>
		</Link>
	);
}
