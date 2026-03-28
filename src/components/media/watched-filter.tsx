"use client";

import { useMemo } from "react";
import { useDiary } from "@/lib/hooks/use-diary";
import type { MediaCard } from "@/types/media";
import { ExpandingRow } from "./expanding-row";
import { HomeCardRow } from "./home-card-row";
import { SpotlightGrid } from "./spotlight-grid";
import { TiltPosterRow } from "./tilt-poster-row";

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
 * Client component that filters out watched titles then renders a row.
 * Supports multiple row variants for different visual styles.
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

	const filtered = useMemo(() => {
		if (!loaded || entries.length === 0) return items;
		// Only filter out movies — TV shows stay visible (user may still be watching)
		const watchedMovieIds = new Set(
			entries.filter((e) => e.mediaType === "movie").map((e) => e.titleId),
		);
		return items.filter((item) => !(item.mediaType === "movie" && watchedMovieIds.has(item.id)));
	}, [items, entries, loaded]);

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
