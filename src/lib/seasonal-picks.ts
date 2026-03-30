/** Seasonal/themed content configuration — only months with genuine seasonal ties */

interface SeasonalConfig {
	title: string;
	icon: string;
	iconColor: "red" | "gold" | "teal" | "purple";
	/** TMDB genre IDs to filter by */
	genres: string;
	/** Minimum vote average for quality filter */
	minRating: number;
}

/** Only months with a real seasonal connection get a themed row */
const SEASONAL_THEMES: Partial<Record<number, SeasonalConfig>> = {
	// January — Award season (Golden Globes, Oscar nominations)
	0: {
		title: "Award Season Picks",
		icon: "🏆",
		iconColor: "gold",
		genres: "18",
		minRating: 7.5,
	},
	// February — Valentine's Day
	1: {
		title: "Love Stories",
		icon: "💕",
		iconColor: "red",
		genres: "10749",
		minRating: 6.5,
	},
	// May–July — Summer blockbuster season
	4: {
		title: "Blockbuster Season",
		icon: "💥",
		iconColor: "red",
		genres: "28,878",
		minRating: 6.5,
	},
	5: {
		title: "Summer Blockbusters",
		icon: "☀️",
		iconColor: "gold",
		genres: "28,12",
		minRating: 6.5,
	},
	6: {
		title: "Sci-Fi Summer",
		icon: "🚀",
		iconColor: "purple",
		genres: "878",
		minRating: 6.5,
	},
	// October — Halloween
	9: {
		title: "Spooky Season",
		icon: "🎃",
		iconColor: "red",
		genres: "27",
		minRating: 6,
	},
	// December — Holidays
	11: {
		title: "Holiday Favorites",
		icon: "🎄",
		iconColor: "red",
		genres: "10751,35",
		minRating: 6,
	},
};

/** Returns seasonal config for the current month, or null if no seasonal tie */
export function getSeasonalConfig(): SeasonalConfig | null {
	const month = new Date().getMonth();
	return SEASONAL_THEMES[month] ?? null;
}
