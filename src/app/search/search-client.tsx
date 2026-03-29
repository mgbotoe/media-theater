"use client";

import { Film, Play, Search, Tv, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PosterFallback } from "@/components/media/poster-fallback";
import { RdBadge } from "@/components/media/rd-badge";
import { WatchedBadge } from "@/components/media/watched-badge";
import { tmdbBackdropUrl, tmdbPosterUrl } from "@/lib/constants";
import { useDebounce } from "@/lib/hooks/use-debounce";
import type { MediaCard } from "@/types/media";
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
				if (!controller.signal.aborted) setLoading(false);
			}
		}

		fetchResults();
		return () => controller.abort();
	}, [debouncedQuery, filters, page]);

	// Split results into featured + spotlight + grid
	const featured = results.length > 0 && page === 1 ? results[0] : null;
	const spotlight = page === 1 ? results.slice(1, 4) : [];
	const gridItems = page === 1 ? results.slice(4) : results;

	return (
		<div className="mx-auto max-w-[1400px] px-4 py-8 md:px-12">
			{/* ── Glass search input ── */}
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
						className="absolute right-5 top-1/2 -translate-y-1/2 text-text-muted transition-colors hover:text-text-primary"
					>
						<X className="h-5 w-5" />
					</button>
				)}
			</div>

			{/* ── Filters ── */}
			<SearchFilterBar
				filters={filters}
				onChange={setFilters}
				showFilters={showFilters}
				onToggleFilters={() => setShowFilters(!showFilters)}
			/>

			{/* ── Results count ── */}
			{!loading && totalResults > 0 && (
				<p className="mb-5 text-[13px] text-text-muted">
					{totalResults.toLocaleString()} results
					{debouncedQuery ? ` for "${debouncedQuery}"` : ""}
				</p>
			)}

			{/* ── Loading ── */}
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

			{/* ── Empty state ── */}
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

			{/* ── Results ── */}
			{!loading && results.length > 0 && (
				<div className="space-y-8">
					{/* Featured top result — hero-style card */}
					{featured && <FeaturedResult media={featured} />}

					{/* Spotlight row — 3 larger cards */}
					{spotlight.length > 0 && (
						<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
							{spotlight.map((item, i) => (
								<SpotlightCard key={item.id} media={item} index={i} />
							))}
						</div>
					)}

					{/* Standard grid */}
					{gridItems.length > 0 && (
						<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
							{gridItems.map((item, i) => (
								<GridCard key={item.id} media={item} index={i} />
							))}
						</div>
					)}

					{/* Pagination */}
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

/** Top result — wide hero card with backdrop + glass info overlay */
function FeaturedResult({ media }: { media: MediaCard }) {
	const posterUrl = tmdbPosterUrl(media.posterPath, "lg");

	return (
		<Link
			href={`/title/${media.id}`}
			className="group relative block overflow-hidden rounded-2xl"
			style={{ animation: "fadeUp 0.5s ease-out both" }}
		>
			{/* Background — poster as blurred backdrop */}
			<div className="relative h-[280px] md:h-[320px]">
				{posterUrl && (
					<Image
						src={posterUrl}
						alt=""
						fill
						sizes="100vw"
						className="object-cover blur-[2px] brightness-[0.3] saturate-[1.4] transition-transform duration-[6s] ease-out group-hover:scale-[1.03]"
					/>
				)}
				<div
					className="absolute inset-0"
					style={{
						background:
							"linear-gradient(to right, rgba(10,10,22,0.9) 0%, rgba(10,10,22,0.4) 50%, rgba(10,10,22,0.7) 100%)",
					}}
				/>
			</div>

			{/* Content overlay */}
			<div className="absolute inset-0 flex items-center gap-6 px-6 md:gap-10 md:px-10">
				{/* Poster */}
				{posterUrl && (
					<div className="hidden flex-shrink-0 md:block">
						<Image
							src={posterUrl}
							alt={media.title}
							width={160}
							height={240}
							className="rounded-xl shadow-[0_16px_48px_rgba(0,0,0,0.6)] transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-[1.02]"
						/>
					</div>
				)}

				{/* Info */}
				<div className="flex-1">
					<div className="mb-2 flex items-center gap-2">
						<span className="rounded-md bg-accent-red px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
							Top Result
						</span>
						<span className="flex h-5 w-5 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
							{media.mediaType === "tv" ? (
								<Tv className="h-2.5 w-2.5 text-accent-teal" />
							) : (
								<Film className="h-2.5 w-2.5 text-accent-gold" />
							)}
						</span>
					</div>

					<h2 className="font-heading text-2xl font-bold text-white md:text-3xl">{media.title}</h2>

					<p className="mt-1 text-[13px] text-text-muted">
						{[media.year, media.genres.slice(0, 3).join(", ")].filter(Boolean).join(" · ")}
					</p>

					{media.overview && (
						<p className="mt-3 line-clamp-2 max-w-[500px] text-sm leading-relaxed text-text-secondary">
							{media.overview}
						</p>
					)}

					<div className="mt-4 flex items-center gap-3">
						<span className="inline-flex items-center gap-2 rounded-[10px] bg-accent-red px-5 py-2 text-[13px] font-semibold text-white shadow-[0_4px_16px_var(--accent-red-glow)] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-[0_8px_28px_var(--accent-red-glow)]">
							<Play className="h-3.5 w-3.5 fill-current" />
							View Details
						</span>
						{media.score !== null && media.score > 0 && (
							<span className="rounded-md border border-[rgba(52,209,191,0.2)] bg-[rgba(52,209,191,0.1)] px-2.5 py-1 font-heading text-sm font-bold text-accent-teal">
								{media.score}
							</span>
						)}
					</div>
				</div>
			</div>
		</Link>
	);
}

/** Spotlight card — larger with overlay info on hover */
function SpotlightCard({ media, index }: { media: MediaCard; index: number }) {
	const posterUrl = tmdbPosterUrl(media.posterPath, "lg");

	return (
		<Link
			href={`/title/${media.id}`}
			className="group relative overflow-hidden rounded-xl transition-all duration-[400ms] ease-[cubic-bezier(0.22,0.61,0.36,1)] hover:-translate-y-1 hover:shadow-[0_16px_48px_rgba(0,0,0,0.5)]"
			style={{ animation: `fadeUp 0.4s ease-out ${0.1 + index * 0.06}s both` }}
		>
			<div className="relative aspect-[2/3]">
				{posterUrl ? (
					<Image
						src={posterUrl}
						alt={media.title}
						fill
						sizes="(max-width: 640px) 100vw, 33vw"
						className="object-cover transition-transform duration-600 ease-[cubic-bezier(0.22,0.61,0.36,1)] group-hover:scale-[1.06]"
					/>
				) : (
					<PosterFallback title={media.title} />
				)}
			</div>

			{/* Score */}
			{media.score !== null && media.score > 0 && (
				<span className="absolute top-2.5 right-2.5 rounded-md border border-[rgba(52,209,191,0.2)] bg-black/45 px-2 py-0.5 font-heading text-xs font-bold text-accent-teal backdrop-blur-xl">
					{media.score}
				</span>
			)}

			{/* Media type */}
			<div className="absolute top-2.5 left-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/50 backdrop-blur-sm">
				{media.mediaType === "tv" ? (
					<Tv className="h-2.5 w-2.5 text-accent-teal" />
				) : (
					<Film className="h-2.5 w-2.5 text-accent-gold" />
				)}
			</div>

			<RdBadge titleId={media.id} />
			<WatchedBadge titleId={media.id} mediaType={media.mediaType} />

			{/* Hover overlay */}
			<div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[rgba(10,10,22,0.92)] via-[rgba(10,10,22,0.3)] to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
				<h4 className="font-heading text-base font-semibold text-white">{media.title}</h4>
				<p className="mt-0.5 text-[11px] text-text-muted">
					{media.year}
					{media.genres.length > 0 && ` · ${media.genres.slice(0, 2).join(", ")}`}
				</p>
				{media.overview && (
					<p className="mt-2 line-clamp-2 text-xs leading-relaxed text-text-secondary">
						{media.overview}
					</p>
				)}
			</div>

			{/* Always-visible title */}
			<div className="pointer-events-none absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-3 pt-8 pb-2.5 transition-opacity duration-300 group-hover:opacity-0">
				<p className="text-[13px] font-semibold text-white">{media.title}</p>
				{media.year && <p className="text-[11px] text-text-muted">{media.year}</p>}
			</div>
		</Link>
	);
}

/** Standard grid card */
function GridCard({ media, index }: { media: MediaCard; index: number }) {
	const posterUrl = tmdbPosterUrl(media.posterPath, "md");

	return (
		<Link
			href={`/title/${media.id}`}
			className="group cursor-pointer"
			style={{ animation: `fadeUp 0.35s ease-out ${0.05 + index * 0.02}s both` }}
		>
			<div className="relative overflow-hidden rounded-xl transition-all duration-[350ms] ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.03] group-hover:shadow-[0_14px_36px_rgba(0,0,0,0.5),0_0_16px_var(--accent-purple-glow)]">
				{posterUrl ? (
					<Image
						src={posterUrl}
						alt={media.title}
						width={342}
						height={513}
						className="aspect-[2/3] w-full object-cover"
					/>
				) : (
					<div className="aspect-[2/3]">
						<PosterFallback title={media.title} />
					</div>
				)}

				<div className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-black/50 backdrop-blur-sm">
					{media.mediaType === "tv" ? (
						<Tv className="h-2.5 w-2.5 text-accent-teal" />
					) : (
						<Film className="h-2.5 w-2.5 text-accent-gold" />
					)}
				</div>

				{media.score !== null && media.score > 0 && (
					<div className="absolute bottom-2 left-2 rounded-md border border-[rgba(52,209,191,0.2)] bg-black/50 px-2 py-0.5 font-heading text-xs font-bold text-accent-teal backdrop-blur-lg">
						{media.score}
					</div>
				)}

				<RdBadge titleId={media.id} />
				<WatchedBadge titleId={media.id} mediaType={media.mediaType} />
			</div>

			<h4 className="mt-2.5 line-clamp-2 text-[13px] font-medium leading-[1.3] text-text-primary transition-colors duration-200 group-hover:text-accent-red">
				{media.title}
			</h4>
			{media.year && <span className="mt-0.5 block text-[11px] text-text-muted">{media.year}</span>}
		</Link>
	);
}
