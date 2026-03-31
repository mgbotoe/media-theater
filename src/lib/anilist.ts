import type { AniListSeasonalEntry, AnimeSeason } from "@/types/anilist";

const ANILIST_URL = "https://graphql.anilist.co";

const SEASONAL_QUERY = `
query ($season: MediaSeason, $year: Int) {
  Page(page: 1, perPage: 50) {
    media(season: $season, seasonYear: $year, type: ANIME, sort: POPULARITY_DESC) {
      id
      idMal
      title { romaji english }
      coverImage { large }
      format
      genres
      averageScore
      status
      nextAiringEpisode { episode airingAt }
      airingSchedule(notYetAired: true, perPage: 1) {
        nodes { airingAt episode }
      }
    }
  }
}`;

function getAiringDay(timestamp: number | null): string | null {
	if (!timestamp) return null;
	const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
	return days[new Date(timestamp * 1000).getDay()];
}

export async function getSeasonalAnime(
	season: AnimeSeason,
	year: number,
): Promise<AniListSeasonalEntry[]> {
	const res = await fetch(ANILIST_URL, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ query: SEASONAL_QUERY, variables: { season, year } }),
		next: { revalidate: 3600 },
	});

	if (!res.ok) throw new Error(`AniList API error: ${res.status}`);
	const data = await res.json();
	const media = data?.data?.Page?.media ?? [];

	return media.map((m: Record<string, unknown>) => {
		const nextAiring = m.nextAiringEpisode as { episode: number; airingAt: number } | null;
		return {
			anilistId: m.id as number,
			malId: (m.idMal as number) ?? null,
			tmdbId: null,
			titleRomaji: (m.title as { romaji: string }).romaji,
			titleEnglish: (m.title as { english: string | null }).english,
			coverImage: (m.coverImage as { large: string } | null)?.large ?? null,
			format: (m.format as string) ?? "TV",
			genres: (m.genres as string[]) ?? [],
			averageScore: (m.averageScore as number) ?? null,
			status: (m.status as string) ?? "UNKNOWN",
			nextEpisode: nextAiring?.episode ?? null,
			nextAiringAt: nextAiring?.airingAt ?? null,
			airingDay: getAiringDay(nextAiring?.airingAt ?? null),
		};
	});
}

export function getCurrentAnimeSeason(): { season: AnimeSeason; year: number } {
	const now = new Date();
	const month = now.getMonth(); // 0-11
	const year = now.getFullYear();
	if (month <= 2) return { season: "WINTER", year };
	if (month <= 5) return { season: "SPRING", year };
	if (month <= 8) return { season: "SUMMER", year };
	return { season: "FALL", year };
}
