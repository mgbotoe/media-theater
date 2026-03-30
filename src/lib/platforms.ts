/** Platform/provider definitions — single source of truth for slugs, TMDB IDs, colors, and logos. */

import { GENRES, TMDB_IMAGE_BASE } from "@/lib/constants";

export interface Platform {
	slug: string;
	name: string;
	tmdbId: string;
	color: string;
	/** TMDB provider logo_path (stable, rarely changes) */
	logoPath: string;
}

export const PLATFORMS: Platform[] = [
	{
		slug: "netflix",
		name: "Netflix",
		tmdbId: "8",
		color: "#E50914",
		logoPath: "/t2yyOv40HZeVlLjYsCsPHnWLk4W.jpg",
	},
	{
		slug: "prime",
		name: "Prime Video",
		tmdbId: "9",
		color: "#00A8E1",
		logoPath: "/emthp39XA2YScoYL1p0sdbAH2WA.jpg",
	},
	{
		slug: "disney-plus",
		name: "Disney+",
		tmdbId: "337",
		color: "#113CCF",
		logoPath: "/7rwgEs15tFwyR9NPQ5vpzxTj19Q.jpg",
	},
	{
		slug: "max",
		name: "Max",
		tmdbId: "1899",
		color: "#B535F6",
		logoPath: "/fksCUZ9QDWZMUwL2LgMtLckROUN.jpg",
	},
	{
		slug: "hulu",
		name: "Hulu",
		tmdbId: "15",
		color: "#1CE783",
		logoPath: "/zxrVdFjIjLqkfnwyghnfywTn3Lh.jpg",
	},
	{
		slug: "apple-tv",
		name: "Apple TV+",
		tmdbId: "350",
		color: "#B4B4B4",
		logoPath: "/6uhKBfmtzFqOcLousHwZuzcrScK.jpg",
	},
	{
		slug: "paramount",
		name: "Paramount+",
		tmdbId: "531",
		color: "#0064FF",
		logoPath: "/xbhHHa1YgtpwhC8lb1NQ3ACVcLd.jpg",
	},
	{
		slug: "peacock",
		name: "Peacock",
		tmdbId: "386",
		color: "#00B4D8",
		logoPath: "/gIAcGTjKKr0KOHL5s4O36roJ8p7.png",
	},
];

export function getPlatformBySlug(slug: string): Platform | undefined {
	return PLATFORMS.find((p) => p.slug === slug);
}

export function getPlatformLogoUrl(logoPath: string): string {
	return `${TMDB_IMAGE_BASE}/w92${logoPath}`;
}

/** Top genre IDs for platform genre browsing */
const PLATFORM_GENRE_IDS = [28, 35, 18, 27, 878, 53, 10749, 99, 16, 14] as const;

/** Short labels for platform genre chips (overrides where GENRES is too verbose) */
const GENRE_SHORT_LABELS: Partial<Record<number, string>> = { 878: "Sci-Fi" };

export const PLATFORM_GENRES = PLATFORM_GENRE_IDS.map((id) => ({
	id: String(id),
	label: GENRE_SHORT_LABELS[id] ?? GENRES[id],
}));
