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

export function AnimeSeasonContent() {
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

	const allGenres = useMemo(() => {
		const set = new Set<string>();
		for (const e of entries) {
			for (const g of e.genres) set.add(g);
		}
		return ["All", ...Array.from(set).sort()];
	}, [entries]);

	const filtered = useMemo(() => {
		return entries.filter((e) => {
			if (genreFilter !== "All" && !e.genres.includes(genreFilter)) return false;
			if (formatFilter !== "All" && e.format !== formatFilter) return false;
			const day = e.airingDay ?? "TBD";
			if (dayFilter !== "All" && day !== dayFilter) return false;
			return true;
		});
	}, [entries, genreFilter, formatFilter, dayFilter]);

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
		<div>
			{/* Season tabs + year selector — canonical butted pill group */}
			<div className="mb-5 flex flex-wrap items-center gap-2">
				<div className="flex">
					{SEASONS.map((s, i) => (
						<button
							key={s}
							type="button"
							onClick={() => setSeason(s)}
							className={cn(
								"border px-3.5 py-2 font-mono text-[10px] tracking-[0.2em] uppercase transition-all",
								season === s
									? "border-brand bg-brand text-background"
									: "border-rule text-ink-dim hover:border-ink-dim hover:text-ink",
								i > 0 && "-ml-px",
							)}
						>
							{s.charAt(0) + s.slice(1).toLowerCase()}
						</button>
					))}
				</div>

				<select
					value={year}
					onChange={(e) => setYear(Number(e.target.value))}
					className="border border-rule bg-panel px-3 py-2 font-mono text-[10px] tracking-[0.18em] text-ink uppercase hover:border-ink-dim focus:border-brand focus:outline-none [&>option]:bg-panel [&>option]:normal-case"
				>
					{[defaultYear - 1, defaultYear, defaultYear + 1].map((y) => (
						<option key={y} value={y}>
							{y}
						</option>
					))}
				</select>
			</div>

			{/* Filters */}
			<div className="mb-8 flex flex-wrap gap-2">
				{(
					[
						{
							value: genreFilter,
							onChange: setGenreFilter,
							options: allGenres,
							allLabel: "All genres",
						},
						{
							value: formatFilter,
							onChange: setFormatFilter,
							options: FORMAT_OPTIONS,
							allLabel: "All formats",
						},
						{
							value: dayFilter,
							onChange: setDayFilter,
							options: ["All", ...DAYS_ORDER],
							allLabel: "All days",
						},
					] as const
				).map((f, i) => (
					<select
						// biome-ignore lint/suspicious/noArrayIndexKey: positional filter bank
						key={i}
						value={f.value}
						onChange={(e) => f.onChange(e.target.value)}
						className="border border-rule bg-panel px-3 py-2 font-mono text-[10px] tracking-[0.16em] text-ink-dim uppercase hover:border-ink-dim hover:text-ink focus:border-brand focus:outline-none [&>option]:bg-panel [&>option]:normal-case [&>option]:text-ink"
					>
						{f.options.map((opt) => (
							<option key={opt} value={opt}>
								{opt === "All" ? f.allLabel : opt}
							</option>
						))}
					</select>
				))}
			</div>

			{/* States */}
			{loading && (
				<p className="mt-8 text-center font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
					Loading {season.toLowerCase()} {year} anime…
				</p>
			)}
			{error && <p className="mt-8 text-center font-serif text-xl italic text-ink-dim">{error}</p>}

			{/* Grouped by airing day */}
			{!loading && !error && (
				<div className="space-y-12">
					{DAYS_ORDER.map((day) => {
						const items = grouped.get(day) ?? [];
						if (items.length === 0) return null;
						return (
							<section key={day}>
								<div className="mb-5 flex items-center gap-3 border-b border-rule pb-3">
									<h2 className="font-mono text-[11px] tracking-[0.2em] text-brand-ink uppercase">
										{day}
									</h2>
									<div className="h-px flex-1 bg-rule" />
									<span className="font-mono text-[10px] tracking-[0.16em] text-ink-faint tabular-nums">
										{items.length}
									</span>
								</div>
								<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
									{items.map((entry) => (
										<AnimeCard key={entry.anilistId} entry={entry} />
									))}
								</div>
							</section>
						);
					})}
					{filtered.length === 0 && (
						<div className="mt-10 border-t border-dashed border-rule pt-16 text-center">
							<p className="font-serif text-2xl italic text-ink-dim">No anime for these filters.</p>
						</div>
					)}
				</div>
			)}
		</div>
	);
}
