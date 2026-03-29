"use client";

import { useMemo } from "react";
import { useTraktProgressContext } from "@/lib/hooks/trakt-progress-context";
import { useDiary } from "@/lib/hooks/use-diary";
import type { MediaCard } from "@/types/media";
import { CinematicRow } from "./cinematic-row";
import { ExpandingRow } from "./expanding-row";
import { HomeCardRow } from "./home-card-row";
import { LeaderboardRow } from "./leaderboard-row";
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
	const { entries, loaded } = useDiary();
	const { getCompletedShowIds } = useTraktProgressContext();

	const completedShows = useMemo(() => getCompletedShowIds(), [getCompletedShowIds]);

	const filtered = useMemo(() => {
		if (!loaded || entries.length === 0) return items;

		const watchedMovieIds = new Set(
			entries.filter((e) => e.mediaType === "movie").map((e) => e.titleId),
		);

		return items.filter((item) => {
			if (item.mediaType === "movie") {
				return !watchedMovieIds.has(item.id);
			}
			return !completedShows.has(item.id);
		});
	}, [items, entries, loaded, completedShows]);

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

	if (variant === "expanding") {
		return <ExpandingRow items={filtered} />;
	}

	if (variant === "spotlight") {
		return <SpotlightGrid items={filtered} />;
	}

	if (variant === "cinematic") {
		return <CinematicRow items={filtered} />;
	}

	if (variant === "leaderboard") {
		return <LeaderboardRow items={filtered} />;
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
