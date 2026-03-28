"use client";

import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PosterGrid } from "@/components/media/poster-grid";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebounce } from "@/lib/hooks/use-debounce";
import type { MediaCard } from "@/types/media";
import { SearchFilterBar, type SearchFilters } from "./search-filters";

export function SearchClient() {
	const [query, setQuery] = useState("");
	const [filters, setFilters] = useState<SearchFilters>({
		type: "all",
		genre: "",
		year: "",
		minRating: "",
		runtime: "",
		certification: "",
	});
	const [page, setPage] = useState(1);
	const [results, setResults] = useState<MediaCard[]>([]);
	const [totalResults, setTotalResults] = useState(0);
	const [totalPages, setTotalPages] = useState(0);
	const [loading, setLoading] = useState(false);
	const [showFilters, setShowFilters] = useState(false);

	const debouncedQuery = useDebounce(query, 400);
	const abortControllerRef = useRef<AbortController | null>(null);
	const prevFiltersRef = useRef({ query: "", ...filters });

	useEffect(() => {
		const filtersChanged =
			prevFiltersRef.current.query !== debouncedQuery ||
			prevFiltersRef.current.type !== filters.type ||
			prevFiltersRef.current.genre !== filters.genre ||
			prevFiltersRef.current.year !== filters.year ||
			prevFiltersRef.current.minRating !== filters.minRating ||
			prevFiltersRef.current.runtime !== filters.runtime ||
			prevFiltersRef.current.certification !== filters.certification;

		if (filtersChanged) {
			prevFiltersRef.current = { query: debouncedQuery, ...filters };
			setPage(1);
		}

		abortControllerRef.current?.abort();
		const controller = new AbortController();
		abortControllerRef.current = controller;

		const currentPage = filtersChanged ? 1 : page;

		async function fetchResults() {
			setLoading(true);
			try {
				const params = new URLSearchParams();
				if (debouncedQuery) params.set("q", debouncedQuery);
				if (filters.type !== "all") params.set("type", filters.type);
				if (filters.genre) params.set("genre", filters.genre);
				if (filters.year) params.set("year", filters.year);
				if (filters.minRating) params.set("minRating", filters.minRating);
				if (filters.runtime) params.set("runtime", filters.runtime);
				if (filters.certification) params.set("certification", filters.certification);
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
	}, [debouncedQuery, filters, page]);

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

			<SearchFilterBar
				filters={filters}
				onChange={setFilters}
				showFilters={showFilters}
				onToggleFilters={() => setShowFilters(!showFilters)}
			/>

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
