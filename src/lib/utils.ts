import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

export function formatRating(value: number | null, maxValue: number = 10): string {
	if (value === null || value === undefined) return "N/A";
	if (maxValue === 100) {
		return `${Math.round(value)}%`;
	}
	return value.toFixed(1);
}

export function formatRuntime(minutes: number): string {
	const hours = Math.floor(minutes / 60);
	const mins = minutes % 60;
	if (hours === 0) return `${mins}m`;
	if (mins === 0) return `${hours}h`;
	return `${hours}h ${mins}m`;
}

export function slugify(type: "movie" | "tv", tmdbId: number): string {
	return `${type}-${tmdbId}`;
}

export function parseSlug(slug: string): { type: "movie" | "tv"; tmdbId: number } | null {
	const match = slug.match(/^(movie|tv)-(\d+)$/);
	if (!match) return null;
	return {
		type: match[1] as "movie" | "tv",
		tmdbId: Number(match[2]),
	};
}

/** Check if a slug is a valid TMDB-resolved ID (type-number format) */
export function isValidSlug(id: string): boolean {
	return /^(movie|tv)-\d+$/.test(id);
}

/** Extract year from a date string like "2024-01-15" */
export function extractYear(date: string | null | undefined): number | null {
	if (!date) return null;
	const year = Number(date.split("-")[0]);
	return Number.isNaN(year) ? null : year;
}

export type ScoreTier = "great" | "good" | "meh" | "bad";

/** Get score tier from a 0-100 normalized score */
export function getScoreTier(normalizedScore: number): ScoreTier {
	if (normalizedScore >= 75) return "great";
	if (normalizedScore >= 60) return "good";
	if (normalizedScore >= 40) return "meh";
	return "bad";
}

/** CSS class for a score tier (text color) */
export function scoreTierTextClass(tier: ScoreTier): string {
	const map: Record<ScoreTier, string> = {
		great: "text-rating-great",
		good: "text-rating-good",
		meh: "text-rating-meh",
		bad: "text-rating-bad",
	};
	return map[tier];
}
