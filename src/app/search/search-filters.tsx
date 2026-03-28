"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GENRES } from "@/lib/constants";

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

const RATING_OPTIONS = [
	{ value: "", label: "Any Rating" },
	{ value: "9", label: "9+ Exceptional" },
	{ value: "7.5", label: "7.5+ Great" },
	{ value: "6", label: "6+ Good" },
	{ value: "5", label: "5+ Average" },
];

const RUNTIME_OPTIONS = [
	{ value: "", label: "Any Length" },
	{ value: "0-90", label: "Under 90 min" },
	{ value: "90-120", label: "90-120 min" },
	{ value: "120-180", label: "2-3 hours" },
	{ value: "180-999", label: "3+ hours" },
];

const CERTIFICATION_OPTIONS = [
	{ value: "", label: "Any Rating" },
	{ value: "G", label: "G" },
	{ value: "PG", label: "PG" },
	{ value: "PG-13", label: "PG-13" },
	{ value: "R", label: "R" },
];

export interface SearchFilters {
	type: string;
	genre: string;
	year: string;
	minRating: string;
	runtime: string;
	certification: string;
}

interface SearchFiltersProps {
	filters: SearchFilters;
	onChange: (filters: SearchFilters) => void;
	showFilters: boolean;
	onToggleFilters: () => void;
}

export function SearchFilterBar({
	filters,
	onChange,
	showFilters,
	onToggleFilters,
}: SearchFiltersProps) {
	const update = (patch: Partial<SearchFilters>) => onChange({ ...filters, ...patch });
	const hasActiveFilters =
		filters.type !== "all" ||
		filters.genre !== "" ||
		filters.year !== "" ||
		filters.minRating !== "" ||
		filters.runtime !== "" ||
		filters.certification !== "";

	const activeCount = [
		filters.type !== "all",
		filters.genre !== "",
		filters.year !== "",
		filters.minRating !== "",
		filters.runtime !== "",
		filters.certification !== "",
	].filter(Boolean).length;

	return (
		<>
			{/* Filter toggle + pills */}
			<div className="mb-6 flex flex-wrap items-center gap-3">
				<Button variant={showFilters ? "secondary" : "ghost"} size="sm" onClick={onToggleFilters}>
					<SlidersHorizontal className="h-4 w-4" />
					Filters
					{activeCount > 0 && (
						<span className="ml-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent-red text-[10px] text-white">
							{activeCount}
						</span>
					)}
				</Button>

				{/* Type pills */}
				<div className="flex gap-1">
					{MEDIA_TYPES.map((t) => (
						<button
							key={t.value}
							type="button"
							onClick={() => update({ type: t.value })}
							className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
								filters.type === t.value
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
						onClick={() =>
							onChange({
								type: "all",
								genre: "",
								year: "",
								minRating: "",
								runtime: "",
								certification: "",
							})
						}
						className="text-xs text-text-muted hover:text-accent-red"
					>
						Clear all
					</button>
				)}
			</div>

			{/* Expanded filters */}
			{showFilters && (
				<div className="mb-6 grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface p-4 sm:grid-cols-3 lg:grid-cols-5">
					<FilterSelect
						id="filter-genre"
						label="Genre"
						value={filters.genre}
						options={GENRE_OPTIONS}
						onChange={(v) => update({ genre: v })}
					/>
					<FilterSelect
						id="filter-year"
						label="Year"
						value={filters.year}
						options={YEAR_OPTIONS}
						onChange={(v) => update({ year: v })}
					/>
					<FilterSelect
						id="filter-rating"
						label="Min Score"
						value={filters.minRating}
						options={RATING_OPTIONS}
						onChange={(v) => update({ minRating: v })}
					/>
					<FilterSelect
						id="filter-runtime"
						label="Runtime"
						value={filters.runtime}
						options={RUNTIME_OPTIONS}
						onChange={(v) => update({ runtime: v })}
					/>
					<FilterSelect
						id="filter-cert"
						label="Certification"
						value={filters.certification}
						options={CERTIFICATION_OPTIONS}
						onChange={(v) => update({ certification: v })}
					/>
				</div>
			)}
		</>
	);
}

function FilterSelect({
	id,
	label,
	value,
	options,
	onChange,
}: {
	id: string;
	label: string;
	value: string;
	options: { value: string; label: string }[];
	onChange: (value: string) => void;
}) {
	return (
		<div>
			<label htmlFor={id} className="mb-1 block text-xs font-medium text-text-muted">
				{label}
			</label>
			<select
				id={id}
				value={value}
				onChange={(e) => onChange(e.target.value)}
				className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm text-text-primary focus:border-accent-purple focus:outline-none"
			>
				{options.map((o) => (
					<option key={o.value} value={o.value}>
						{o.label}
					</option>
				))}
			</select>
		</div>
	);
}
