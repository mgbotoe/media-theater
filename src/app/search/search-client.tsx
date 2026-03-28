"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PosterGrid } from "@/components/media/poster-grid";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { GENRES } from "@/lib/constants";
import { useDebounce } from "@/lib/hooks/use-debounce";
import type { MediaCard } from "@/types/media";

const MEDIA_TYPES = [
	{ value: "all", label: "All" },
	{ value: "movie", label: "Movies" },
	{ value: "tv", label: "TV Shows" },
] as const;

const YEAR_OPTIONS = (() => {
	const currentYear = new Date().getFullYear();
	const years: { value: string; label: string }[] = [{ value: "", label: "Any Year" }];
	for (let y = currentYear + 1; y >= 1990; y--) {
		years.push({ value: String(y), label: String(y) });
	}
	return years;
})();

const GENRE_OPTIONS = [
	{ value: "", label: "All Genres" },
	...Object.entries(GENRES)
		.filter(([id]) => Number(id) < 10000)
		.map(([id, name]) => ({ value: id, label: name }))
		.sort((a, b) => a.label.localeCompare(b.label)),
];

export function SearchClient() {
	const [query, setQuery] = useState("");
	const [type, setType] = useState("all");
	const [genre, setGenre] = useState("");
	const [year, setYear] = useState("");
	const [page, setPage] = useState(1);
	const [results, setResults] = useState<MediaCard[]>([]);
	const [totalResults, setTotalResults] = useState(0);
	const [totalPages, setTotalPages] = useState(0);
	const [loading, setLoading] = useState(false);
	const [showFilters, setShowFilters] = useState(false);

	const debouncedQuery = useDebounce(query, 400);
	const abortControllerRef = useRef<AbortController | null>(null);
	const prevFiltersRef = useRef({ query: "", type: "all", genre: "", year: "" });

	useEffect(() => {
		// Reset page to 1 when filters change (not on page change)
		const filtersChanged =
			prevFiltersRef.current.query !== debouncedQuery ||
			prevFiltersRef.current.type !== type ||
			prevFiltersRef.current.genre !== genre ||
			prevFiltersRef.current.year !== year;

		if (filtersChanged) {
			prevFiltersRef.current = { query: debouncedQuery, type, genre, year };
			setPage(1);
			// Don't return — fall through to fetch with page=1
		}

		// Abort any in-flight request
		abortControllerRef.current?.abort();
		const controller = new AbortController();
		abortControllerRef.current = controller;

		const currentPage = filtersChanged ? 1 : page;

		async function fetchResults() {
			setLoading(true);
			try {
				const params = new URLSearchParams();
				if (debouncedQuery) params.set("q", debouncedQuery);
				if (type !== "all") params.set("type", type);
				if (genre) params.set("genre", genre);
				if (year) params.set("year", year);
				params.set("page", String(currentPage));

				const res = await fetch(`/api/search?${params.toString()}`, {
					signal: controller.signal,
				});

				if (!res.ok) {
					setResults([]);
					setTotalPages(0);
					setTotalResults(0);
					return;
				}

				const data: { cards: MediaCard[]; totalPages: number; totalResults: number } =
					await res.json();

				if (!controller.signal.aborted) {
					setResults(data.cards ?? []);
					setTotalPages(data.totalPages ?? 0);
					setTotalResults(data.totalResults ?? 0);
				}
			} catch (error) {
				if (error instanceof DOMException && error.name === "AbortError") return;
				setResults([]);
			} finally {
				if (!controller.signal.aborted) {
					setLoading(false);
				}
			}
		}

		fetchResults();

		return () => controller.abort();
	}, [debouncedQuery, type, genre, year, page]);

	const hasActiveFilters = type !== "all" || genre !== "" || year !== "";

	return (
		<div className="mx-auto max-w-7xl px-4 py-6 md:px-8">
			{/* Search input */}
			<div className="relative mb-4">
				<Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-text-muted" />
				<input
					type="text"
					value={query}
					onChange={(e) => setQuery(e.target.value)}
					placeholder="Search movies and TV shows..."
					className="h-12 w-full rounded-xl border border-border bg-surface pl-12 pr-12 text-text-primary placeholder:text-text-muted focus:border-accent-purple focus:outline-none focus:ring-1 focus:ring-accent-purple"
				/>
				{query && (
					<button
						type="button"
						onClick={() => setQuery("")}
						className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
					>
						<X className="h-5 w-5" />
					</button>
				)}
			</div>

			{/* Filter toggle + pills */}
			<div className="mb-6 flex flex-wrap items-center gap-3">
				<Button
					variant={showFilters ? "secondary" : "ghost"}
					size="sm"
					onClick={() => setShowFilters(!showFilters)}
				>
					<SlidersHorizontal className="h-4 w-4" />
					Filters
					{hasActiveFilters && (
						<span className="ml-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent-red text-[10px] text-white">
							{[type !== "all", genre !== "", year !== ""].filter(Boolean).length}
						</span>
					)}
				</Button>

				{/* Type pills */}
				<div className="flex gap-1">
					{MEDIA_TYPES.map((t) => (
						<button
							key={t.value}
							type="button"
							onClick={() => setType(t.value)}
							className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
								type === t.value
									? "bg-accent-purple text-white"
									: "bg-surface-raised text-text-secondary hover:text-text-primary"
							}`}
						>
							{t.label}
						</button>
					))}
				</div>

				{hasActiveFilters && (
					<button
						type="button"
						onClick={() => {
							setType("all");
							setGenre("");
							setYear("");
						}}
						className="text-xs text-text-muted hover:text-accent-red"
					>
						Clear all
					</button>
				)}
			</div>

			{/* Expanded filters */}
			{showFilters && (
				<div className="mb-6 grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface p-4 sm:grid-cols-3">
					<div>
						<label
							htmlFor="filter-genre"
							className="mb-1 block text-xs font-medium text-text-muted"
						>
							Genre
						</label>
						<select
							id="filter-genre"
							value={genre}
							onChange={(e) => setGenre(e.target.value)}
							className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm text-text-primary focus:border-accent-purple focus:outline-none"
						>
							{GENRE_OPTIONS.map((g) => (
								<option key={g.value} value={g.value}>
									{g.label}
								</option>
							))}
						</select>
					</div>
					<div>
						<label htmlFor="filter-year" className="mb-1 block text-xs font-medium text-text-muted">
							Year
						</label>
						<select
							id="filter-year"
							value={year}
							onChange={(e) => setYear(e.target.value)}
							className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm text-text-primary focus:border-accent-purple focus:outline-none"
						>
							{YEAR_OPTIONS.map((y) => (
								<option key={y.value} value={y.value}>
									{y.label}
								</option>
							))}
						</select>
					</div>
				</div>
			)}

			{/* Results count */}
			{!loading && (
				<p className="mb-4 text-sm text-text-muted">
					{totalResults > 0
						? `${totalResults.toLocaleString()} results${debouncedQuery ? ` for "${debouncedQuery}"` : ""}`
						: debouncedQuery
							? `No results for "${debouncedQuery}"`
							: "Browse popular titles or search above"}
				</p>
			)}

			{/* Results */}
			{loading ? (
				<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
					{Array.from({ length: 18 }).map((_, i) => (
						<div key={i}>
							<Skeleton className="aspect-[2/3] w-full rounded-lg" />
							<Skeleton className="mt-2 h-4 w-3/4" />
							<Skeleton className="mt-1 h-3 w-1/2" />
						</div>
					))}
				</div>
			) : results.length > 0 ? (
				<>
					<PosterGrid items={results} />

					{/* Pagination */}
					{totalPages > 1 && (
						<div className="mt-8 flex items-center justify-center gap-3">
							<Button
								variant="secondary"
								size="sm"
								onClick={() => setPage((p) => Math.max(1, p - 1))}
								disabled={page <= 1}
							>
								Previous
							</Button>
							<span className="text-sm text-text-secondary">
								Page {page} of {Math.min(totalPages, 500)}
							</span>
							<Button
								variant="secondary"
								size="sm"
								onClick={() => setPage((p) => p + 1)}
								disabled={page >= totalPages}
							>
								Next
							</Button>
						</div>
					)}
				</>
			) : null}
		</div>
	);
}
