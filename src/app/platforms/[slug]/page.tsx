import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { movieToCard, tvToCard } from "@/lib/enrich";
import { getPlatformBySlug, PLATFORMS } from "@/lib/platforms";
import { discoverMovies, discoverTv } from "@/lib/tmdb-discover";
import { PlatformContent } from "./platform-content";

export const revalidate = 900; // 15 minutes — must be literal for Next.js 16

export function generateStaticParams() {
	return PLATFORMS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: {
	params: Promise<{ slug: string }>;
}): Promise<Metadata> {
	const { slug } = await props.params;
	const platform = getPlatformBySlug(slug);
	if (!platform) return { title: "Platform Not Found" };
	return {
		title: `What's on ${platform.name}`,
		description: `Browse trending, top rated, and new releases on ${platform.name}`,
	};
}

export default async function PlatformPage(props: { params: Promise<{ slug: string }> }) {
	const { slug } = await props.params;
	const platform = getPlatformBySlug(slug);
	if (!platform) notFound();

	const today = new Date();
	const monthAgo = new Date(today);
	monthAgo.setDate(monthAgo.getDate() - 30);
	const todayStr = today.toISOString().slice(0, 10);
	const monthAgoStr = monthAgo.toISOString().slice(0, 10);

	const providerFilter = {
		withWatchProviders: platform.tmdbId,
		watchRegion: "US",
	};

	const [
		trendingMovies,
		trendingTv,
		topRatedMovies,
		topRatedTv,
		newMovies,
		newTv,
		hiddenGemMovies,
		quickWatchMovies,
		bingeworthyTv,
	] = await Promise.all([
		discoverMovies({ ...providerFilter, sortBy: "popularity.desc" }),
		discoverTv({ ...providerFilter, sortBy: "popularity.desc" }),
		discoverMovies({ ...providerFilter, sortBy: "vote_average.desc", voteCountGte: 200 }),
		discoverTv({ ...providerFilter, sortBy: "vote_average.desc", voteCountGte: 200 }),
		discoverMovies({
			...providerFilter,
			sortBy: "primary_release_date.desc",
			releaseDateLte: todayStr,
			releaseDateGte: monthAgoStr,
		}),
		discoverTv({
			...providerFilter,
			sortBy: "first_air_date.desc",
			airDateLte: todayStr,
			airDateGte: monthAgoStr,
		}),
		discoverMovies({
			...providerFilter,
			sortBy: "vote_average.desc",
			voteCountGte: 50,
			voteCountLte: 500,
			voteAverageGte: 7,
		}),
		discoverMovies({ ...providerFilter, sortBy: "popularity.desc", withRuntimeLte: 100 }),
		discoverTv({ ...providerFilter, sortBy: "vote_average.desc", voteCountGte: 100 }),
	]);

	const sections = {
		trendingMovies: trendingMovies.results.slice(0, 20).map(movieToCard),
		trendingTv: trendingTv.results.slice(0, 20).map(tvToCard),
		topRatedMovies: topRatedMovies.results.slice(0, 20).map(movieToCard),
		topRatedTv: topRatedTv.results.slice(0, 20).map(tvToCard),
		newMovies: newMovies.results.slice(0, 20).map(movieToCard),
		newTv: newTv.results.slice(0, 20).map(tvToCard),
		hiddenGems: hiddenGemMovies.results.slice(0, 20).map(movieToCard),
		quickWatch: quickWatchMovies.results.slice(0, 20).map(movieToCard),
		bingeworthy: bingeworthyTv.results.slice(0, 20).map(tvToCard),
	};

	// Server-side dedup before passing to client
	const allItems = [
		...new Map(
			Object.values(sections)
				.flat()
				.map((item) => [item.id, item]),
		).values(),
	];

	return <PlatformContent platform={platform} sections={sections} allItems={allItems} />;
}
