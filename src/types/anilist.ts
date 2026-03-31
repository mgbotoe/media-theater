export interface AniListSeasonalEntry {
	anilistId: number;
	malId: number | null;
	tmdbId: number | null;
	titleRomaji: string;
	titleEnglish: string | null;
	coverImage: string | null;
	format: string;
	genres: string[];
	averageScore: number | null;
	status: string;
	nextEpisode: number | null;
	nextAiringAt: number | null;
	airingDay: string | null;
}

export type AnimeSeason = "WINTER" | "SPRING" | "SUMMER" | "FALL";
