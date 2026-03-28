"use client";

import { useMemo } from "react";
import { useDiary } from "@/lib/hooks/use-diary";
import type { MediaCard } from "@/types/media";
import { HomeCardRow } from "./home-card-row";
import { TiltPosterRow } from "./tilt-poster-row";

interface WatchedCardRowProps {
	items: MediaCard[];
	title: string;
	icon?: string;
	iconColor?: "red" | "teal" | "gold" | "purple";
	seeAllHref?: string;
	minItems?: number;
	variant?: "card" | "tilt";
}

/**
 * Client component that filters out watched titles then renders a card row.
 * Avoids render-prop pattern which is incompatible with server→client boundary.
 */
export function WatchedCardRow({
	items,
	title,
	icon,
	iconColor,
	seeAllHref,
	minItems = 0,
	variant = "card",
}: WatchedCardRowProps) {
	const { entries, loaded } = useDiary();

	const filtered = useMemo(() => {
		if (!loaded || entries.length === 0) return items;
		const watchedIds = new Set(entries.map((e) => e.titleId));
		return items.filter((item) => !watchedIds.has(item.id));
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
