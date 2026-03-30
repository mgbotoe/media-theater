import type { Metadata } from "next";
import { movieToCard, tvToCard } from "@/lib/enrich";
import { PLATFORMS } from "@/lib/platforms";
import { discoverMovies, discoverTv } from "@/lib/tmdb-discover";
import { PlatformLobby } from "./platform-lobby";

export const revalidate = 900; // 15 minutes — must be literal for Next.js 16

export const metadata: Metadata = {
	title: "Platforms",
	description: "Browse streaming platforms — see what's trending on Netflix, Disney+, and more",
};

export default async function PlatformsPage() {
	// Fetch trending per platform for poster previews — allSettled for resilience
	const results = await Promise.allSettled(
		PLATFORMS.map(async (platform) => {
			const [movies, tv] = await Promise.all([
				discoverMovies({
					withWatchProviders: platform.tmdbId,
					watchRegion: "US",
					sortBy: "popularity.desc",
				}),
				discoverTv({
					withWatchProviders: platform.tmdbId,
					watchRegion: "US",
					sortBy: "popularity.desc",
				}),
			]);

			return [
				platform.slug,
				[...movies.results.slice(0, 3).map(movieToCard), ...tv.results.slice(0, 2).map(tvToCard)],
			] as const;
		}),
	);

	const previewMap = Object.fromEntries(
		results
			.filter(
				(r): r is PromiseFulfilledResult<readonly [string, ReturnType<typeof movieToCard>[]]> =>
					r.status === "fulfilled",
			)
			.map((r) => r.value),
	);

	return <PlatformLobby previews={previewMap} />;
}
