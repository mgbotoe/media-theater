import type { Metadata } from "next";
import { MOODS } from "@/lib/moods";
import { searchMulti } from "@/lib/tmdb-discover";
import { MoodClient } from "./mood-client";

export const metadata: Metadata = {
	title: "Mood",
	description: "Get AI-powered movie and TV recommendations based on your mood",
};

// 12h revalidate — backdrops are static metadata; cache aggressively.
export const revalidate = 43200;

interface MoodPageProps {
	searchParams: Promise<{ q?: string }>;
}

/**
 * Pre-fetch a backdrop path for each mood's iconic example title via TMDB multi-search.
 * Used as the dim tinted image layer behind each mood card (platforms-card pattern).
 * Missing/failed lookups return null and the card falls back to the hue gradient only.
 */
async function loadMoodBackdrops(): Promise<Record<string, string | null>> {
	const entries = await Promise.all(
		MOODS.map(async (mood) => {
			try {
				const results = await searchMulti(mood.examples[0], 1);
				const match =
					results.results.find((r) => "backdrop_path" in r && r.backdrop_path) ??
					results.results[0] ??
					null;
				const backdrop =
					match && "backdrop_path" in match && typeof match.backdrop_path === "string"
						? match.backdrop_path
						: null;
				return [mood.value, backdrop] as const;
			} catch {
				return [mood.value, null] as const;
			}
		}),
	);
	return Object.fromEntries(entries);
}

export default async function MoodPage({ searchParams }: MoodPageProps) {
	const [{ q }, moodBackdrops] = await Promise.all([searchParams, loadMoodBackdrops()]);
	return <MoodClient initialMood={q} moodBackdrops={moodBackdrops} />;
}
