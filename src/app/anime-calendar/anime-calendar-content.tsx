"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { cn } from "@/lib/utils";
import type { AniListSeasonalEntry, AnimeSeason } from "@/types/anilist";
import { AnimeCard } from "./anime-card";

const SEASONS: AnimeSeason[] = ["WINTER", "SPRING", "SUMMER", "FALL"];
const DAYS_ORDER = [
	"Monday",
	"Tuesday",
	"Wednesday",
	"Thursday",
	"Friday",
	"Saturday",
	"Sunday",
	"TBD",
];
const FORMAT_OPTIONS = ["All", "TV", "ONA", "OVA", "MOVIE", "SPECIAL"];

function getCurrentSeason(): { season: AnimeSeason; year: number } {
	const month = new Date().getMonth();
	const year = new Date().getFullYear();
	if (month <= 2) return { season: "WINTER", year };
	if (month <= 5) return { season: "SPRING", year };
	if (month <= 8) return { season: "SUMMER", year };
	return { season: "FALL", year };
}

export function AnimeCalendarContent() {
	const { season: defaultSeason, year: defaultYear } = getCurrentSeason();

	const [season, setSeason] = useState<AnimeSeason>(defaultSeason);
	const [year, setYear] = useState(defaultYear);
	const [entries, setEntries] = useState<AniListSeasonalEntry[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [genreFilter, setGenreFilter] = useState("All");
	const [formatFilter, setFormatFilter] = useState("All");
	const [dayFilter, setDayFilter] = useState("All");

	const fetchAnime = useCallback(async (s: AnimeSeason, y: number) => {
		setLoading(true);
		setError(null);
		try {
			const res = await fetch(`/api/anime/seasonal?season=${s}&year=${y}`);
			if (!res.ok) throw new Error("Failed to fetch");
			const data = (await res.json()) as { entries: AniListSeasonalEntry[] };
			setEntries(data.entries ?? []);
		} catch {
			setError("Could not load seasonal anime. Please try again.");
			setEntries([]);
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void fetchAnime(season, year);
	}, [season, year, fetchAnime]);

	// Derive all available genres for the filter
	const allGenres = useMemo(() => {
		const set = new Set<string>();
		for (const e of entries) {
			for (const g of e.genres) set.add(g);
		}
		return ["All", ...Array.from(set).sort()];
	}, [entries]);

	// Apply filters
	const filtered = useMemo(() => {
		return entries.filter((e) => {
			if (genreFilter !== "All" && !e.genres.includes(genreFilter)) return false;
			if (formatFilter !== "All" && e.format !== formatFilter) return false;
			const day = e.airingDay ?? "TBD";
			if (dayFilter !== "All" && day !== dayFilter) return false;
			return true;
		});
	}, [entries, genreFilter, formatFilter, dayFilter]);

	// Group by airing day
	const grouped = useMemo(() => {
		const map = new Map<string, AniListSeasonalEntry[]>();
		for (const day of DAYS_ORDER) map.set(day, []);
		for (const e of filtered) {
			const day = e.airingDay ?? "TBD";
			const bucket = map.get(day) ?? [];
			bucket.push(e);
			map.set(day, bucket);
		}
		return map;
	}, [filtered]);

	return (
		<div className="min-h-screen px-4 pt-20 pb-12 md:px-10">
			{/* Header */}
			<div className="mb-8">
				<h1 className="font-heading text-3xl font-bold text-text-primary">Anime Calendar</h1>
				<p className="mt-1 text-sm text-text-muted">Seasonal airing schedule from AniList</p>
			</div>

			{/* Season tabs + year selector */}
			<div className="mb-6 flex flex-wrap items-center gap-3">
				<div className="flex rounded-xl border border-border bg-surface-secondary p-1">
					{SEASONS.map((s) => (
						<button
							key={s}
							type="button"
							onClick={() => setSeason(s)}
							className={cn(
								"rounded-lg px-4 py-1.5 text-[13px] font-medium capitalize transition-all duration-200",
								season === s
									? "bg-white/[0.08] text-text-primary"
									: "text-text-muted hover:text-text-primary",
							)}
						>
							{s.charAt(0) + s.slice(1).toLowerCase()}
						</button>
					))}
				</div>

				<select
					value={year}
					onChange={(e) => setYear(Number(e.target.value))}
					className="rounded-xl border border-border bg-surface-secondary px-3 py-2 text-[13px] text-text-primary focus:outline-none"
				>
					{[defaultYear - 1, defaultYear, defaultYear + 1].map((y) => (
						<option key={y} value={y}>
							{y}
						</option>
					))}
				</select>
			</div>

			{/* Filters */}
			<div className="mb-8 flex flex-wrap gap-3">
				<select
					value={genreFilter}
					onChange={(e) => setGenreFilter(e.target.value)}
					className="rounded-xl border border-border bg-surface-secondary px-3 py-2 text-[13px] text-text-muted focus:outline-none"
				>
					{allGenres.map((g) => (
						<option key={g} value={g}>
							{g === "All" ? "All Genres" : g}
						</option>
					))}
				</select>

				<select
					value={formatFilter}
					onChange={(e) => setFormatFilter(e.target.value)}
					className="rounded-xl border border-border bg-surface-secondary px-3 py-2 text-[13px] text-text-muted focus:outline-none"
				>
					{FORMAT_OPTIONS.map((f) => (
						<option key={f} value={f}>
							{f === "All" ? "All Formats" : f}
						</option>
					))}
				</select>

				<select
					value={dayFilter}
					onChange={(e) => setDayFilter(e.target.value)}
					className="rounded-xl border border-border bg-surface-secondary px-3 py-2 text-[13px] text-text-muted focus:outline-none"
				>
					<option value="All">All Days</option>
					{DAYS_ORDER.map((d) => (
						<option key={d} value={d}>
							{d}
						</option>
					))}
				</select>
			</div>

			{/* States */}
			{loading && (
				<p className="text-center text-sm text-text-muted">
					Loading {season.toLowerCase()} {year} anime...
				</p>
			)}
			{error && <p className="text-center text-sm text-red-400">{error}</p>}

			{/* Grouped by airing day */}
			{!loading && !error && (
				<div className="space-y-10">
					{DAYS_ORDER.map((day) => {
						const items = grouped.get(day) ?? [];
						if (items.length === 0) return null;
						return (
							<section key={day}>
								<h2 className="mb-4 font-heading text-lg font-semibold text-text-primary">
									{day}
									<span className="ml-2 text-sm font-normal text-text-muted">({items.length})</span>
								</h2>
								<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
									{items.map((entry) => (
										<AnimeCard key={entry.anilistId} entry={entry} />
									))}
								</div>
							</section>
						);
					})}
					{filtered.length === 0 && (
						<p className="text-center text-sm text-text-muted">
							No anime found for the selected filters.
						</p>
					)}
				</div>
			)}
		</div>
	);
}
