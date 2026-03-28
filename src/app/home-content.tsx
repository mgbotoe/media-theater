"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BecauseYouWatched } from "@/components/media/because-you-watched";
import { CommunityPicks } from "@/components/media/community-picks";
import { FilteredPosterRow } from "@/components/media/filtered-poster-row";
import { RdToggle } from "@/components/media/rd-toggle";
import { useRdAvailability } from "@/lib/hooks/use-rd-availability";
import type { MediaCard } from "@/types/media";

const RD_PREF_KEY = "cinevault-rd-filter";

interface HomeContentProps {
	trendingCards: MediaCard[];
	tvCards: MediaCard[];
	newReleaseCards: MediaCard[];
	topMovieCards: MediaCard[];
	topTvCards: MediaCard[];
	criticsCards: MediaCard[];
	actionCards: MediaCard[];
	sciFiCards: MediaCard[];
	dramaCards: MediaCard[];
	animeCards: MediaCard[];
	hiddenGemCards: MediaCard[];
	upcomingCards: MediaCard[];
}

export function HomeContent({
	trendingCards,
	tvCards,
	newReleaseCards,
	topMovieCards,
	topTvCards,
	criticsCards,
	actionCards,
	sciFiCards,
	dramaCards,
	animeCards,
	hiddenGemCards,
	upcomingCards,
}: HomeContentProps) {
	const [rdEnabled, setRdEnabled] = useState(false);

	useEffect(() => {
		const stored = localStorage.getItem(RD_PREF_KEY);
		if (stored === "true") setRdEnabled(true);
	}, []);

	const toggleRd = useCallback(() => {
		setRdEnabled((prev) => {
			const next = !prev;
			localStorage.setItem(RD_PREF_KEY, String(next));
			return next;
		});
	}, []);

	// Collect all items for RD checking
	const allItems = useMemo(
		() => [
			...trendingCards,
			...tvCards,
			...newReleaseCards,
			...topMovieCards,
			...topTvCards,
			...criticsCards,
			...actionCards,
			...sciFiCards,
			...dramaCards,
			...animeCards,
			...hiddenGemCards,
		],
		[
			trendingCards,
			tvCards,
			newReleaseCards,
			topMovieCards,
			topTvCards,
			criticsCards,
			actionCards,
			sciFiCards,
			dramaCards,
			animeCards,
			hiddenGemCards,
		],
	);

	// Dedupe for the RD check
	const uniqueItems = useMemo(() => {
		const seen = new Set<string>();
		return allItems.filter((item) => {
			if (seen.has(item.id)) return false;
			seen.add(item.id);
			return true;
		});
	}, [allItems]);

	const { available: rdAvailable, loading: rdLoading } = useRdAvailability(uniqueItems, rdEnabled);

	return (
		<div className="mx-auto max-w-7xl space-y-8">
			<div className="flex justify-end px-4 md:px-0">
				<RdToggle enabled={rdEnabled} onToggle={toggleRd} loading={rdLoading} />
			</div>

			{/* Personalized */}
			<BecauseYouWatched />
			<CommunityPicks />

			<FilteredPosterRow
				title="Trending Movies"
				items={trendingCards}
				seeAllHref="/search?type=movie"
				rdAvailable={rdEnabled ? rdAvailable : undefined}
			/>
			<FilteredPosterRow
				title="Popular TV Shows"
				items={tvCards}
				seeAllHref="/search?type=tv"
				rdAvailable={rdEnabled ? rdAvailable : undefined}
			/>
			<FilteredPosterRow
				title="New Releases"
				items={newReleaseCards}
				seeAllHref="/search?type=movie"
				rdAvailable={rdEnabled ? rdAvailable : undefined}
			/>
			<FilteredPosterRow
				title="Top Rated Movies"
				items={topMovieCards}
				seeAllHref="/search?type=movie"
				rdAvailable={rdEnabled ? rdAvailable : undefined}
			/>
			<FilteredPosterRow
				title="Top Rated TV"
				items={topTvCards}
				seeAllHref="/search?type=tv"
				rdAvailable={rdEnabled ? rdAvailable : undefined}
			/>
			<FilteredPosterRow
				title="Critics' Picks"
				items={criticsCards}
				rdAvailable={rdEnabled ? rdAvailable : undefined}
			/>
			<FilteredPosterRow
				title="Action & Thriller"
				items={actionCards}
				seeAllHref="/search?type=movie&genre=28"
				rdAvailable={rdEnabled ? rdAvailable : undefined}
			/>
			<FilteredPosterRow
				title="Sci-Fi & Fantasy"
				items={sciFiCards}
				seeAllHref="/search?type=movie&genre=878"
				rdAvailable={rdEnabled ? rdAvailable : undefined}
			/>
			<FilteredPosterRow
				title="Drama"
				items={dramaCards}
				seeAllHref="/search?type=movie&genre=18"
				rdAvailable={rdEnabled ? rdAvailable : undefined}
			/>
			<FilteredPosterRow
				title="Animation & Anime"
				items={animeCards}
				seeAllHref="/search?type=tv"
				rdAvailable={rdEnabled ? rdAvailable : undefined}
			/>
			<FilteredPosterRow
				title="Hidden Gems"
				items={hiddenGemCards}
				rdAvailable={rdEnabled ? rdAvailable : undefined}
			/>
			<FilteredPosterRow title="Coming Soon" items={upcomingCards} minItems={1} />
		</div>
	);
}
