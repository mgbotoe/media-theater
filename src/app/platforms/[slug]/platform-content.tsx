"use client";

import { useState } from "react";
import { AmbientSection } from "@/components/media/ambient-section";
import { HomeRdWrapper } from "@/components/media/home-rd-wrapper";
import { WatchedCardRow } from "@/components/media/watched-filter";
import { AnimateIn } from "@/components/ui/animate-in";
import type { Platform } from "@/lib/platforms";
import type { MediaCard } from "@/types/media";
import { type ContentFilter, ContentFilterToggle } from "./content-filter";
import { PlatformGenreChips } from "./genre-chips";
import { PlatformHero } from "./platform-hero";

interface PlatformSections {
	trendingMovies: MediaCard[];
	trendingTv: MediaCard[];
	topRatedMovies: MediaCard[];
	topRatedTv: MediaCard[];
	newMovies: MediaCard[];
	newTv: MediaCard[];
	hiddenGems: MediaCard[];
	quickWatch: MediaCard[];
	bingeworthy: MediaCard[];
}

interface PlatformContentProps {
	platform: Platform;
	sections: PlatformSections;
	allItems: MediaCard[];
}

export function PlatformContent({ platform, sections, allItems }: PlatformContentProps) {
	const [filter, setFilter] = useState<ContentFilter>("all");
	const pq = new URLSearchParams({ provider: platform.tmdbId }).toString();

	const showMovies = filter !== "tv";
	const showTv = filter !== "movies";

	return (
		<HomeRdWrapper items={allItems}>
			<div className="-mt-14 pb-8">
				<PlatformHero
					platform={platform}
					posterPath={sections.trendingMovies[0]?.posterPath ?? null}
					allItems={allItems}
				/>

				{/* Content type toggle */}
				<ContentFilterToggle filter={filter} onChange={setFilter} />

				{/* Trending Movies — expanding cards */}
				{showMovies && (
					<AnimateIn className="mx-auto max-w-[1400px] px-4 pt-6 md:px-12 md:pt-8">
						<WatchedCardRow
							items={sections.trendingMovies}
							variant="expanding"
							minItems={3}
							title={`Trending on ${platform.name}`}
							icon="↗"
							iconColor="purple"
							seeAllHref={`/search?type=movie&${pq}`}
						/>
					</AnimateIn>
				)}

				{/* Trending TV */}
				{showTv && (
					<AnimateIn className="mx-auto mt-6 max-w-[1400px] px-4 md:mt-8 md:px-12">
						<WatchedCardRow
							items={sections.trendingTv}
							minItems={3}
							variant="tv"
							title="Popular Series"
							icon="▶"
							iconColor="gold"
							seeAllHref={`/search?type=tv&${pq}`}
						/>
					</AnimateIn>
				)}

				{/* Top Rated Movies — spotlight grid */}
				{showMovies && (
					<AnimateIn className="mx-auto mt-8 max-w-[1400px] px-4 md:mt-10 md:px-12">
						<WatchedCardRow
							items={sections.topRatedMovies}
							variant="spotlight"
							minItems={7}
							title="Critics' Picks"
							icon="★"
							iconColor="red"
							seeAllHref={`/search?type=movie&minRating=7.5&${pq}`}
						/>
					</AnimateIn>
				)}

				{/* New Releases — tilt row with ambient backdrop */}
				{showMovies && (
					<AnimateIn>
						<AmbientSection
							posterPath={sections.newMovies[0]?.posterPath}
							className="mt-8 py-10 md:mt-10 md:py-12"
						>
							<div className="mx-auto max-w-[1400px] px-4 md:px-12">
								<WatchedCardRow
									items={sections.newMovies}
									minItems={3}
									variant="tilt"
									title="Just Dropped"
									icon="✨"
									iconColor="teal"
									seeAllHref={`/search?type=movie&${pq}`}
								/>
							</div>
						</AmbientSection>
					</AnimateIn>
				)}

				{/* New TV */}
				{showTv && sections.newTv.length >= 3 && (
					<AnimateIn className="mx-auto mt-6 max-w-[1400px] px-4 md:mt-8 md:px-12">
						<WatchedCardRow
							items={sections.newTv}
							minItems={3}
							title="New Episodes & Series"
							icon="🆕"
							iconColor="purple"
							seeAllHref={`/search?type=tv&${pq}`}
						/>
					</AnimateIn>
				)}

				{/* Top Rated TV — cinematic row */}
				{showTv && (
					<AnimateIn>
						<div className="section-band mt-8 md:mt-10">
							<div className="mx-auto max-w-[1400px] px-4 md:px-12">
								<WatchedCardRow
									items={sections.topRatedTv}
									minItems={3}
									variant="cinematic"
									title="Best of Series"
									icon="🏆"
									iconColor="gold"
									seeAllHref={`/search?type=tv&minRating=7.5&${pq}`}
								/>
							</div>
						</div>
					</AnimateIn>
				)}

				{/* Hidden Gems */}
				{showMovies && (
					<AnimateIn className="mx-auto mt-8 max-w-[1400px] px-4 md:mt-10 md:px-12">
						<WatchedCardRow
							items={sections.hiddenGems}
							minItems={3}
							title="Hidden Gems"
							icon="💎"
							iconColor="teal"
							seeAllHref={`/search?type=movie&minRating=7&${pq}`}
						/>
					</AnimateIn>
				)}

				{/* Quick Watch — movies under 100 min */}
				{showMovies && (
					<AnimateIn className="mx-auto mt-6 max-w-[1400px] px-4 md:mt-8 md:px-12">
						<WatchedCardRow
							items={sections.quickWatch}
							minItems={3}
							title="Quick Watch"
							icon="⚡"
							iconColor="red"
							seeAllHref={`/search?type=movie&runtime=0-100&${pq}`}
						/>
					</AnimateIn>
				)}

				{/* Binge-Worthy Series */}
				{showTv && (
					<AnimateIn>
						<AmbientSection
							posterPath={sections.bingeworthy[0]?.posterPath}
							className="mt-8 py-10 md:mt-10 md:py-12"
						>
							<div className="mx-auto max-w-[1400px] px-4 md:px-12">
								<WatchedCardRow
									items={sections.bingeworthy}
									minItems={3}
									variant="tilt"
									title="Binge-Worthy"
									icon="🍿"
									iconColor="purple"
									seeAllHref={`/search?type=tv&minRating=7.5&${pq}`}
								/>
							</div>
						</AmbientSection>
					</AnimateIn>
				)}

				{/* Genre Quick Access */}
				<AnimateIn className="mx-auto mt-8 max-w-[1400px] px-4 pb-8 md:mt-10 md:px-12">
					<PlatformGenreChips platformTmdbId={platform.tmdbId} />
				</AnimateIn>
			</div>
		</HomeRdWrapper>
	);
}
