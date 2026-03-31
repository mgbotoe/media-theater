interface SeasonMap {
	season: number;
	episodeCount: number;
	/** Cumulative episode count at the START of this season */
	offset: number;
}

/**
 * Build a season map from TMDB season data.
 * Skips Season 0 (specials). Episode numbering starts at 1
 * from Season 1 Episode 1.
 */
export function buildSeasonMap(
	tvSeasons: { seasonNumber: number; episodes: { episode_number: number }[] }[],
): SeasonMap[] {
	let offset = 0;
	const result: SeasonMap[] = [];
	for (const s of tvSeasons) {
		if (s.seasonNumber === 0) continue; // Skip specials
		const epCount = s.episodes.filter((e) => e.episode_number >= 1).length;
		result.push({ season: s.seasonNumber, episodeCount: epCount, offset });
		offset += epCount;
	}
	return result;
}

/** Convert absolute episode number (1-indexed) to season+episode */
export function absoluteToSeasonEpisode(
	absolute: number,
	seasonMap: SeasonMap[],
): { season: number; episode: number } | null {
	for (const s of seasonMap) {
		if (absolute <= s.offset + s.episodeCount) {
			return { season: s.season, episode: absolute - s.offset };
		}
	}
	return null;
}

/** Convert season+episode to absolute episode number (1-indexed) */
export function seasonEpisodeToAbsolute(
	season: number,
	episode: number,
	seasonMap: SeasonMap[],
): number | null {
	const found = seasonMap.find((s) => s.season === season);
	if (!found) return null;
	return found.offset + episode;
}

/** Calculate arc progress based on watched absolute episode numbers */
export function getArcProgress(
	startEp: number,
	endEp: number,
	watchedAbsolute: Set<number>,
): { watched: number; total: number; percentage: number } {
	const total = endEp - startEp + 1;
	let watched = 0;
	for (let ep = startEp; ep <= endEp; ep++) {
		if (watchedAbsolute.has(ep)) watched++;
	}
	return { watched, total, percentage: total > 0 ? Math.round((watched / total) * 100) : 0 };
}

/** Check if a TV show is eligible for arc tracking */
export function isArcEligible(
	genres: { id: number; name: string }[],
	originCountry: string[],
	totalEpisodes: number,
): boolean {
	const isAnimation = genres.some((g) => g.id === 16);
	const isJapanese = originCountry.includes("JP");
	return isAnimation && isJapanese && totalEpisodes >= 50;
}
