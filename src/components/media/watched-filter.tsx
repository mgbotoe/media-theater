"use client";

import { useEffect, useMemo, useState } from "react";
import { useDiary } from "@/lib/hooks/use-diary";
import type { MediaCard } from "@/types/media";
import { ExpandingRow } from "./expanding-row";
import { HomeCardRow } from "./home-card-row";
import { SpotlightGrid } from "./spotlight-grid";
import { TiltPosterRow } from "./tilt-poster-row";

const TRAKT_PROGRESS_KEY = "cinevault-trakt-show-progress";

interface WatchedCardRowProps {
	items: MediaCard[];
	title?: string;
	icon?: string;
	iconColor?: "red" | "teal" | "gold" | "purple";
	seeAllHref?: string;
	minItems?: number;
	variant?: "card" | "tilt" | "expanding" | "spotlight";
}

/**
 * Load completed TV show IDs from Trakt progress cache.
 * A show is "completed" when remaining === 0.
 */
function getCompletedShowIds(): Set<string> {
	if (typeof window === "undefined") return new Set();
	try {
		const raw = localStorage.getItem(TRAKT_PROGRESS_KEY);
		if (!raw) return new Set();
		const data = JSON.parse(raw) as Record<string, { remaining?: number }>;
		const completed = new Set<string>();
		for (const [tmdbId, entry] of Object.entries(data)) {
			if (entry.remaining === 0) {
				completed.add(`tv-${tmdbId}`);
			}
		}
		return completed;
	} catch {
		return new Set();
	}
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
	const [completedShows, setCompletedShows] = useState<Set<string>>(new Set());

	// Load Trakt progress from localStorage
	useEffect(() => {
		setCompletedShows(getCompletedShowIds());
	}, []);

	const filtered = useMemo(() => {
		if (!loaded || entries.length === 0) return items;

		const watchedMovieIds = new Set(
			entries.filter((e) => e.mediaType === "movie").map((e) => e.titleId),
		);

		return items.filter((item) => {
			// Movies: hide if watched
			if (item.mediaType === "movie") {
				return !watchedMovieIds.has(item.id);
			}
			// TV: hide only if fully completed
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
