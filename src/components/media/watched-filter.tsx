"use client";

import { useMemo } from "react";
import { useTraktProgressContext } from "@/lib/hooks/trakt-progress-context";
import { useDiary } from "@/lib/hooks/use-diary";
import type { MediaCard } from "@/types/media";
import { CinematicRow } from "./cinematic-row";
import { ExpandingRow } from "./expanding-row";
import { HomeCardRow } from "./home-card-row";
import { LeaderboardRow } from "./leaderboard-row";
import { SectionHeader } from "./section-header";
import { SpotlightGrid } from "./spotlight-grid";
import { TiltPosterRow } from "./tilt-poster-row";
import { TvCardRow } from "./tv-card-row";

interface WatchedCardRowProps {
	items: MediaCard[];
	title?: string;
	icon?: string;
	iconColor?: "red" | "teal" | "gold" | "purple";
	seeAllHref?: string;
	minItems?: number;
	variant?: "card" | "tilt" | "expanding" | "spotlight" | "cinematic" | "leaderboard" | "tv";
}

/**
 * Client component that filters out watched titles then renders a row.
 * Movies: hidden if any diary entry exists.
 * TV shows: hidden only if fully completed (Trakt progress remaining === 0).
 */
export function WatchedCardRow({
	items,
	title = "",
	icon,
	iconColor,
	seeAllHref,
	minItems = 0,
	variant = "card",
}: WatchedCardRowProps) {
	const { entries, loaded: diaryLoaded } = useDiary();
	const { getCompletedShowIds, loaded: progressLoaded } = useTraktProgressContext();

	const completedShows = useMemo(() => getCompletedShowIds(), [getCompletedShowIds]);

	const filtered = useMemo(() => {
		// Wait for both diary AND Trakt progress to load before filtering
		const loaded = diaryLoaded && progressLoaded;
		if (!loaded) return items;

		const watchedMovieIds = new Set(
			entries.filter((e) => e.mediaType === "movie").map((e) => e.titleId),
		);
		const watchedTvIds = new Set(entries.filter((e) => e.mediaType === "tv").map((e) => e.titleId));

		return items.filter((item) => {
			if (item.mediaType === "movie") {
				return !watchedMovieIds.has(item.id);
			}
			// TV: filter if fully completed via Trakt OR logged in diary
			return !completedShows.has(item.id) && !watchedTvIds.has(item.id);
		});
	}, [items, entries, diaryLoaded, progressLoaded, completedShows]);

	if (filtered.length < minItems) return null;

	if (variant === "tilt") {
		return (
			<TiltPosterRow
				title={title}
				icon={icon}
				iconColor={iconColor}
				seeAllHref={seeAllHref}
				items={filtered}
			/>
		);
	}

	// These variants don't have a built-in SectionHeader, so wrap them
	if (variant === "expanding") {
		return (
			<section>
				{title && (
					<SectionHeader title={title} icon={icon} iconColor={iconColor} seeAllHref={seeAllHref} />
				)}
				<ExpandingRow items={filtered} />
			</section>
		);
	}

	if (variant === "spotlight") {
		return (
			<section>
				{title && (
					<SectionHeader title={title} icon={icon} iconColor={iconColor} seeAllHref={seeAllHref} />
				)}
				<SpotlightGrid items={filtered} />
			</section>
		);
	}

	if (variant === "cinematic") {
		return (
			<section>
				{title && (
					<SectionHeader title={title} icon={icon} iconColor={iconColor} seeAllHref={seeAllHref} />
				)}
				<CinematicRow items={filtered} />
			</section>
		);
	}

	if (variant === "leaderboard") {
		return (
			<section>
				{title && (
					<SectionHeader title={title} icon={icon} iconColor={iconColor} seeAllHref={seeAllHref} />
				)}
				<LeaderboardRow items={filtered} />
			</section>
		);
	}

	if (variant === "tv") {
		return (
			<TvCardRow
				title={title}
				icon={icon}
				iconColor={iconColor}
				seeAllHref={seeAllHref}
				items={filtered}
			/>
		);
	}

	return (
		<HomeCardRow
			title={title}
			icon={icon}
			iconColor={iconColor}
			seeAllHref={seeAllHref}
			items={filtered}
		/>
	);
}
