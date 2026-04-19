"use client";

import { Dice5 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useDebounce } from "@/lib/hooks/use-debounce";
import type { MediaCard } from "@/types/media";
import { FeaturedResult, GridCard, SpotlightCard } from "./search-cards";
import { SearchFilterBar, type SearchFilters } from "./search-filters";

export interface JumpToPerson {
	id: number;
	name: string;
	role: "Director" | "Actor";
	signature: string;
	profileUrl: string | null;
}

export interface PopularTonightPick {
	rank: number;
	titleId: string;
	title: string;
	score: number | null;
	year: string | null;
}

interface SearchClientProps {
	jumpToPeople: JumpToPerson[];
	popularTonight: PopularTonightPick[];
}

const RECENT_HINTS = [
	"Villeneuve",
	"Slow burn",
	"A24 horror",
	"2024 films",
	"Prestige TV",
	"Noir masters",
];

const FILTER_PILLS = [
	{ id: "all", label: "Everything" },
	{ id: "movie", label: "Films" },
	{ id: "tv", label: "TV" },
	{ id: "anime", label: "Anime" },
	{ id: "people", label: "People" },
] as const;

interface PersonHit {
	id: number;
	name: string;
	profilePath: string | null;
	knownFor: string;
	department: string;
}

export function SearchClient({ jumpToPeople, popularTonight }: SearchClientProps) {
	const [query, setQuery] = useState("");
	const [filters, setFilters] = useState<SearchFilters>({
		type: "all",
		genre: "",
		year: "",
		minRating: "",
		runtime: "",
		certification: "",
		provider: "",
	});
	const [page, setPage] = useState(1);
	const [results, setResults] = useState<MediaCard[]>([]);
	const [people, setPeople] = useState<PersonHit[]>([]);
	const [totalResults, setTotalResults] = useState(0);
	const [totalPages, setTotalPages] = useState(0);
	const [loading, setLoading] = useState(false);
	const [showFilters, setShowFilters] = useState(false);
	const inputRef = useRef<HTMLInputElement>(null);

	const debouncedQuery = useDebounce(query, 400);
	const abortControllerRef = useRef<AbortController | null>(null);
	const prevFiltersRef = useRef({ query: "", ...filters });
	const skipPageResetRef = useRef(false);

	useEffect(() => {
		inputRef.current?.focus();
	}, []);

	useEffect(() => {
		const filtersChanged =
			prevFiltersRef.current.query !== debouncedQuery ||
			prevFiltersRef.current.type !== filters.type ||
			prevFiltersRef.current.genre !== filters.genre ||
			prevFiltersRef.current.year !== filters.year ||
			prevFiltersRef.current.minRating !== filters.minRating ||
			prevFiltersRef.current.runtime !== filters.runtime ||
			prevFiltersRef.current.certification !== filters.certification ||
			prevFiltersRef.current.provider !== filters.provider;

		if (filtersChanged) {
			prevFiltersRef.current = { query: debouncedQuery, ...filters };
			if (!skipPageResetRef.current) setPage(1);
		}

		abortControllerRef.current?.abort();
		const controller = new AbortController();
		abortControllerRef.current = controller;
		const currentPage = filtersChanged && !skipPageResetRef.current ? 1 : page;
		skipPageResetRef.current = false;

		async function fetchResults() {
			setLoading(true);
			try {
				const peoplePromise = debouncedQuery
					? fetch(
							`https://api.themoviedb.org/3/search/person?query=${encodeURIComponent(
								debouncedQuery,
							)}&include_adult=false`,
							{
								signal: controller.signal,
								headers: { Accept: "application/json" },
							},
						)
							.then((r) => (r.ok ? r.json() : { results: [] }))
							.catch(() => ({ results: [] }))
					: Promise.resolve({ results: [] });

				const titlesPromise =
					filters.type === "people"
						? Promise.resolve({ cards: [], totalPages: 0, totalResults: 0 })
						: (async () => {
								const params = new URLSearchParams();
								if (debouncedQuery) params.set("q", debouncedQuery);
								if (filters.type !== "all") params.set("type", filters.type);
								if (filters.genre) params.set("genre", filters.genre);
								if (filters.year) params.set("year", filters.year);
								if (filters.minRating) params.set("minRating", filters.minRating);
								if (filters.runtime) params.set("runtime", filters.runtime);
								if (filters.certification) params.set("certification", filters.certification);
								if (filters.provider) params.set("provider", filters.provider);
								params.set("page", String(currentPage));
								const res = await fetch(`/api/search?${params.toString()}`, {
									signal: controller.signal,
								});
								if (!res.ok) return { cards: [], totalPages: 0, totalResults: 0 };
								return res.json() as Promise<{
									cards: MediaCard[];
									totalPages: number;
									totalResults: number;
								}>;
							})();

				const [titlesData, peopleData] = await Promise.all([titlesPromise, peoplePromise]);
				if (controller.signal.aborted) return;

				setResults(titlesData.cards ?? []);
				setTotalPages(titlesData.totalPages ?? 0);
				setTotalResults(titlesData.totalResults ?? 0);

				const hits: PersonHit[] = (peopleData.results ?? [])
					.filter(
						(p: { profile_path?: string | null; known_for_department?: string }) =>
							p.known_for_department === "Directing" ||
							p.known_for_department === "Acting" ||
							Boolean(p.profile_path),
					)
					.slice(0, 12)
					.map(
						(p: {
							id: number;
							name: string;
							profile_path: string | null;
							known_for?: { title?: string; name?: string }[];
							known_for_department: string;
						}) => ({
							id: p.id,
							name: p.name,
							profilePath: p.profile_path,
							knownFor: (p.known_for ?? [])
								.map((k) => k.title ?? k.name ?? "")
								.filter(Boolean)
								.slice(0, 2)
								.join(" · "),
							department: p.known_for_department,
						}),
					);
				setPeople(hits);
			} catch (error) {
				if (error instanceof DOMException && error.name === "AbortError") return;
				setResults([]);
				setPeople([]);
			} finally {
				if (!controller.signal.aborted) setLoading(false);
			}
		}

		fetchResults();
		return () => controller.abort();
	}, [debouncedQuery, filters, page]);

	const handleSurpriseMe = () => {
		skipPageResetRef.current = true;
		setQuery("");
		setFilters({
			type: "all",
			genre: "",
			year: "",
			minRating: "7",
			runtime: "",
			certification: "",
			provider: "",
		});
		setPage(Math.floor(Math.random() * 5) + 1);
	};

	const featured = results.length > 0 && page === 1 ? results[0] : null;
	const spotlight = page === 1 ? results.slice(1, 4) : [];
	const gridItems = page === 1 ? results.slice(4) : results;
	const hasQuery = Boolean(debouncedQuery || filters.genre || filters.year || filters.minRating);

	// Scroll to results on any pill change — Everything/Films/TV/Anime/People.
	const resultsRef = useRef<HTMLDivElement>(null);
	const prevTypeRef = useRef(filters.type);
	useEffect(() => {
		if (prevTypeRef.current !== filters.type) {
			prevTypeRef.current = filters.type;
			if (resultsRef.current) {
				resultsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
			}
		}
	}, [filters.type]);

	return (
		<div className="mx-auto max-w-[1400px] px-6 py-10 md:px-12 md:py-14">
			{/* Editorial head */}
			<div className="border-b border-rule pb-8 md:pb-10">
				<div className="mb-5 flex items-center gap-2.5 font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase">
					<span className="text-brand-ink">/00/</span>
					<span>The Index</span>
				</div>

				{/* Giant Fraunces input */}
				<div className="flex items-center gap-5">
					<svg
						className="h-7 w-7 flex-shrink-0 text-ink-faint"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.5"
						aria-hidden="true"
					>
						<circle cx="11" cy="11" r="7" />
						<line x1="16" y1="16" x2="21" y2="21" />
					</svg>
					<input
						ref={inputRef}
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						placeholder="a film, a director, a mood, a year…"
						className="w-full bg-transparent py-2 font-serif text-4xl font-medium text-ink placeholder:italic placeholder:text-ink-whisper focus:outline-none md:text-6xl"
						style={{ letterSpacing: "-0.02em" }}
					/>
					{query && (
						<button
							type="button"
							onClick={() => setQuery("")}
							className="flex-shrink-0 border border-rule px-3 py-1.5 font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase transition-colors hover:border-brand hover:text-brand-ink"
						>
							Clear
						</button>
					)}
				</div>

				{/* Filter pills */}
				<div className="mt-6 flex flex-wrap items-center gap-2 md:gap-3">
					{FILTER_PILLS.map((p) => (
						<button
							key={p.id}
							type="button"
							onClick={() => setFilters((f) => ({ ...f, type: p.id }))}
							className={`border px-3.5 py-2 font-mono text-[10px] tracking-[0.2em] uppercase transition-all ${
								filters.type === p.id
									? "border-brand bg-brand text-background"
									: "border-rule text-ink-dim hover:border-ink-dim hover:text-ink"
							}`}
						>
							{p.label}
						</button>
					))}
					<button
						type="button"
						onClick={() => setShowFilters((s) => !s)}
						className={`border px-3.5 py-2 font-mono text-[10px] tracking-[0.2em] uppercase transition-all ${
							showFilters
								? "border-ink-dim text-ink"
								: "border-rule text-ink-faint hover:border-ink-dim hover:text-ink"
						}`}
					>
						More filters
					</button>
					<div className="flex-1" />
					<button
						type="button"
						onClick={handleSurpriseMe}
						className="inline-flex items-center gap-2 border border-rule px-3.5 py-2 font-mono text-[10px] tracking-[0.2em] text-ink-dim uppercase transition-all hover:border-brand hover:text-brand-ink"
					>
						<Dice5 className="h-3.5 w-3.5" />
						Surprise me
					</button>
				</div>

				{showFilters && (
					<div className="mt-5 border-t border-rule-2 pt-5">
						<SearchFilterBar
							filters={filters}
							onChange={setFilters}
							showFilters={showFilters}
							onToggleFilters={() => setShowFilters(!showFilters)}
						/>
					</div>
				)}
			</div>

			{/* Empty state — editorial 3-column */}
			{!hasQuery && !loading && (
				<div className="mt-12 grid gap-12 md:grid-cols-[1fr_1.2fr_1fr] md:gap-10">
					{/* Recent queries */}
					<div>
						<div className="mb-4 font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
							Recent queries
						</div>
						<div className="border-t border-rule">
							{RECENT_HINTS.map((r) => (
								<button
									key={r}
									type="button"
									onClick={() => setQuery(r)}
									className="flex w-full items-center justify-between border-b border-rule bg-transparent py-3.5 text-left font-serif text-lg italic text-ink-dim transition-all hover:text-brand-ink hover:pl-2.5"
								>
									<span>{r}</span>
									<span className="font-mono text-[11px] tracking-[0.2em]">→</span>
								</button>
							))}
						</div>
					</div>

					{/* Jump to — mix of directors & actors */}
					<div>
						<div className="mb-4 font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
							Jump to
						</div>
						<div className="flex flex-col gap-1.5">
							{jumpToPeople.map((p) => (
								<Link
									key={p.id}
									href={`/person/${p.id}`}
									className="group grid grid-cols-[44px_1fr_auto] items-center gap-3 border border-rule bg-panel px-3 py-2 transition-all hover:border-brand hover:bg-panel-2"
								>
									<div className="relative h-11 w-11 overflow-hidden rounded-full border border-rule bg-panel-2">
										{p.profileUrl ? (
											<Image
												src={p.profileUrl}
												alt={p.name}
												fill
												sizes="44px"
												className="object-cover grayscale-[0.3] transition-all group-hover:grayscale-0"
											/>
										) : (
											<div className="flex h-full w-full items-center justify-center font-serif text-sm text-ink-dim">
												{p.name
													.split(" ")
													.map((w) => w[0])
													.slice(0, 2)
													.join("")}
											</div>
										)}
									</div>
									<div className="min-w-0">
										<div className="font-serif text-base font-medium leading-tight text-ink truncate">
											{p.name}
										</div>
										<div className="font-mono text-[9px] tracking-[0.18em] text-ink-faint uppercase">
											{p.role} ·{" "}
											<span className="font-serif italic normal-case text-ink-dim tracking-normal">
												{p.signature}
											</span>
										</div>
									</div>
									<span className="font-mono text-[11px] tracking-[0.2em] text-ink-faint">→</span>
								</Link>
							))}
						</div>
					</div>

					{/* Popular tonight — numbered list, sized to match jump-to column */}
					<div>
						<div className="mb-4 font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
							Popular tonight
						</div>
						<div className="flex flex-col gap-1.5">
							{popularTonight.map((p) => (
								<Link
									key={p.titleId}
									href={`/title/${p.titleId}`}
									className="group grid grid-cols-[auto_1fr_auto] items-center gap-4 border border-rule bg-panel px-4 py-3 transition-all hover:border-brand hover:bg-panel-2"
								>
									<span className="font-mono text-[11px] tracking-[0.18em] text-ink-faint tabular-nums">
										{String(p.rank).padStart(2, "0")}
									</span>
									<div className="min-w-0">
										<div className="truncate font-serif text-base font-medium leading-tight text-ink group-hover:text-brand-ink">
											{p.title}
										</div>
										<div className="mt-0.5 font-mono text-[9px] tracking-[0.18em] text-ink-faint uppercase">
											{p.year ?? "—"}
										</div>
									</div>
									{p.score !== null && (
										<span className="font-mono text-[12px] text-brand-ink tabular-nums">
											{p.score}
										</span>
									)}
								</Link>
							))}
						</div>
					</div>
				</div>
			)}

			{/* Results anchor for scroll-into-view on pill click */}
			<div ref={resultsRef} aria-hidden="true" />

			{/* Results count */}
			{hasQuery && !loading && totalResults > 0 && (
				<div className="mt-10 flex items-baseline justify-between border-b border-rule pb-3">
					<div className="font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
						{totalResults.toLocaleString()} hit{totalResults === 1 ? "" : "s"}
						{debouncedQuery && (
							<span>
								{" · "}
								<span className="text-ink">&ldquo;{debouncedQuery}&rdquo;</span>
							</span>
						)}
					</div>
					<div className="font-mono text-[10px] tracking-[0.18em] text-ink-whisper uppercase">
						Page {page} / {Math.min(totalPages, 500)}
					</div>
				</div>
			)}

			{/* Loading skeleton */}
			{loading && (
				<div className="mt-12 space-y-4">
					<div className="shimmer-skeleton h-[320px] w-full" />
					<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
						{Array.from({ length: 12 }).map((_, i) => (
							<div key={i}>
								<div className="shimmer-skeleton aspect-[2/3] w-full" />
								<div className="shimmer-skeleton mt-2.5 h-4 w-3/4" />
							</div>
						))}
					</div>
				</div>
			)}

			{/* People section — above title results when matches exist */}
			{!loading &&
				people.length > 0 &&
				filters.type !== "movie" &&
				filters.type !== "tv" &&
				filters.type !== "anime" && (
					<div className="mt-10 border-t border-rule pt-6">
						<div className="mb-5 font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
							People · {people.length} match{people.length === 1 ? "" : "es"}
						</div>
						<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
							{people.map((p) => (
								<Link key={p.id} href={`/person/${p.id}`} className="group flex flex-col">
									<div className="relative aspect-[2/3] overflow-hidden border border-rule bg-panel transition-all group-hover:border-brand">
										{p.profilePath ? (
											<img
												src={`https://image.tmdb.org/t/p/w342${p.profilePath}`}
												alt={p.name}
												className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
												loading="lazy"
											/>
										) : (
											<div className="flex h-full w-full items-center justify-center bg-panel-2 font-serif text-3xl text-ink-faint">
												{p.name
													.split(" ")
													.map((w) => w[0])
													.slice(0, 2)
													.join("")}
											</div>
										)}
									</div>
									<div className="mt-3">
										<div className="font-mono text-[9px] tracking-[0.2em] text-ink-faint uppercase">
											{p.department}
										</div>
										<div className="mt-1 font-serif text-base font-medium leading-tight text-ink group-hover:text-brand-ink">
											{p.name}
										</div>
										{p.knownFor && (
											<div className="mt-1 font-serif text-[12px] italic text-ink-dim line-clamp-1">
												{p.knownFor}
											</div>
										)}
									</div>
								</Link>
							))}
						</div>
					</div>
				)}

			{/* People-only filter: no-results state */}
			{!loading && filters.type === "people" && people.length === 0 && debouncedQuery && (
				<div className="mt-16 border-t border-dashed border-rule pt-20 text-center">
					<p className="font-serif text-3xl italic text-ink-dim">
						No people for &ldquo;{debouncedQuery}.&rdquo;
					</p>
				</div>
			)}

			{/* No-results with query */}
			{hasQuery && !loading && results.length === 0 && filters.type !== "people" && (
				<div className="mt-16 border-t border-dashed border-rule pt-20 text-center">
					<p className="font-serif text-3xl italic text-ink-dim">
						Nothing for &ldquo;{debouncedQuery}.&rdquo;
					</p>
					<p className="mt-3 font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
						Try a looser query or adjust the filters
					</p>
				</div>
			)}

			{/* Title results */}
			{!loading && results.length > 0 && filters.type !== "people" && (
				<div className="mt-10 space-y-10">
					{featured && <FeaturedResult media={featured} />}

					{spotlight.length > 0 && (
						<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
							{spotlight.map((item, i) => (
								<SpotlightCard key={item.id} media={item} index={i} />
							))}
						</div>
					)}

					{gridItems.length > 0 && (
						<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
							{gridItems.map((item, i) => (
								<GridCard key={item.id} media={item} index={i} />
							))}
						</div>
					)}

					{totalPages > 1 && (
						<div className="flex items-center justify-center gap-6 border-t border-rule pt-6 font-mono text-[11px] tracking-[0.2em] uppercase">
							<button
								type="button"
								onClick={() => setPage((p) => Math.max(1, p - 1))}
								disabled={page <= 1}
								className="text-ink-dim transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
							>
								← Prev
							</button>
							<span className="text-ink-faint tabular-nums">
								{page} / {Math.min(totalPages, 500)}
							</span>
							<button
								type="button"
								onClick={() => setPage((p) => p + 1)}
								disabled={page >= totalPages}
								className="text-ink-dim transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
							>
								Next →
							</button>
						</div>
					)}
				</div>
			)}
		</div>
	);
}
