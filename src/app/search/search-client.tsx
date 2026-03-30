"use client";

import { Dice5, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useDebounce } from "@/lib/hooks/use-debounce";
import type { MediaCard } from "@/types/media";
import { FeaturedResult, GridCard, SpotlightCard } from "./search-cards";
import { SearchFilterBar, type SearchFilters } from "./search-filters";

const SEARCH_PLACEHOLDERS = [
	"Search for 'Inception'...",
	"Search for 'Breaking Bad'...",
	"Search for 'The Godfather'...",
	"Search for 'Stranger Things'...",
	"Search for 'Parasite'...",
	"Search for 'The Office'...",
	"Search for 'Interstellar'...",
	"Search for 'Succession'...",
];

export function SearchClient() {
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
	const [totalResults, setTotalResults] = useState(0);
	const [totalPages, setTotalPages] = useState(0);
	const [loading, setLoading] = useState(false);
	const [showFilters, setShowFilters] = useState(false);

	const debouncedQuery = useDebounce(query, 400);
	const abortControllerRef = useRef<AbortController | null>(null);
	const prevFiltersRef = useRef({ query: "", ...filters });
	const skipPageResetRef = useRef(false);

	// Cycling placeholder suggestions
	const [placeholderIdx, setPlaceholderIdx] = useState(0);

	useEffect(() => {
		if (query) return;
		const interval = setInterval(() => {
			setPlaceholderIdx((i) => (i + 1) % SEARCH_PLACEHOLDERS.length);
		}, 3000);
		return () => clearInterval(interval);
	}, [query]);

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
			if (!skipPageResetRef.current) {
				setPage(1);
			}
		}

		abortControllerRef.current?.abort();
		const controller = new AbortController();
		abortControllerRef.current = controller;
		// Use page as-is when Surprise Me set a random page (skipPageResetRef)
		const currentPage = filtersChanged && !skipPageResetRef.current ? 1 : page;
		skipPageResetRef.current = false;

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
				if (filters.provider) params.set("provider", filters.provider);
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

	// Split results into featured + spotlight + grid
	const featured = results.length > 0 && page === 1 ? results[0] : null;
	const spotlight = page === 1 ? results.slice(1, 4) : [];
	const gridItems = page === 1 ? results.slice(4) : results;

	return (
		<div className="mx-auto max-w-[1400px] px-4 py-8 md:px-12">
			{/* Glass search input */}
			<div className="relative mb-6">
				<Search className="absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-text-muted" />
				<input
					type="text"
					value={query}
					onChange={(e) => setQuery(e.target.value)}
					placeholder={query ? "" : SEARCH_PLACEHOLDERS[placeholderIdx]}
					className="h-14 w-full rounded-2xl border border-white/[0.06] bg-[rgba(18,18,38,0.55)] pl-14 pr-14 text-base text-text-primary backdrop-blur-[24px] placeholder:text-text-muted focus:border-accent-purple/40 focus:outline-none focus:shadow-[0_0_20px_var(--accent-purple-glow)]"
				/>
				{query && (
					<button
						type="button"
						onClick={() => setQuery("")}
						aria-label="Clear search"
						className="absolute right-5 top-1/2 -translate-y-1/2 text-text-muted transition-colors hover:text-text-primary"
					>
						<X className="h-5 w-5" />
					</button>
				)}
			</div>

			{/* Filters + Surprise Me */}
			<div className="mb-6 flex items-center gap-3">
				<div className="flex-1">
					<SearchFilterBar
						filters={filters}
						onChange={setFilters}
						showFilters={showFilters}
						onToggleFilters={() => setShowFilters(!showFilters)}
					/>
				</div>
				<button
					type="button"
					onClick={handleSurpriseMe}
					className="flex items-center gap-2 rounded-[10px] border border-accent-purple/20 bg-accent-purple/8 px-4 py-2 text-[13px] font-semibold text-accent-purple transition-all duration-200 hover:bg-accent-purple/15"
				>
					<Dice5 className="h-4 w-4" />
					<span className="hidden sm:inline">Surprise Me</span>
				</button>
			</div>

			{/* Results count */}
			{!loading && totalResults > 0 && (
				<p className="mb-5 text-[13px] text-text-muted">
					{totalResults.toLocaleString()} results
					{debouncedQuery ? ` for "${debouncedQuery}"` : ""}
				</p>
			)}

			{/* Loading skeletons */}
			{loading && (
				<div className="space-y-6">
					<div className="shimmer-skeleton h-[280px] w-full rounded-2xl md:h-[320px]" />
					<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
						{Array.from({ length: 12 }).map((_, i) => (
							<div key={i}>
								<div className="shimmer-skeleton aspect-[2/3] w-full rounded-xl" />
								<div className="shimmer-skeleton mt-2.5 h-4 w-3/4 rounded" />
							</div>
						))}
					</div>
				</div>
			)}

			{/* Empty state */}
			{!loading && results.length === 0 && (
				<div className="py-16 text-center">
					<Search className="mx-auto mb-4 h-12 w-12 text-text-muted/30" />
					<p className="text-lg font-medium text-text-secondary">
						{debouncedQuery
							? `No results for "${debouncedQuery}"`
							: "Search for movies and TV shows"}
					</p>
					<p className="mt-1 text-sm text-text-muted">
						{debouncedQuery
							? "Try different keywords or adjust your filters"
							: "Or use filters to discover something new"}
					</p>
				</div>
			)}

			{/* Results */}
			{!loading && results.length > 0 && (
				<div className="space-y-8">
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
						<div className="flex items-center justify-center gap-4 pt-4">
							<button
								type="button"
								onClick={() => setPage((p) => Math.max(1, p - 1))}
								disabled={page <= 1}
								className="rounded-[10px] border border-white/[0.08] bg-white/[0.06] px-5 py-2 text-[13px] font-semibold text-text-primary transition-all duration-200 hover:bg-white/10 disabled:opacity-30"
							>
								Previous
							</button>
							<span className="text-sm text-text-muted">
								Page {page} of {Math.min(totalPages, 500)}
							</span>
							<button
								type="button"
								onClick={() => setPage((p) => p + 1)}
								disabled={page >= totalPages}
								className="rounded-[10px] border border-white/[0.08] bg-white/[0.06] px-5 py-2 text-[13px] font-semibold text-text-primary transition-all duration-200 hover:bg-white/10 disabled:opacity-30"
							>
								Next
							</button>
						</div>
					)}
				</div>
			)}
		</div>
	);
}
