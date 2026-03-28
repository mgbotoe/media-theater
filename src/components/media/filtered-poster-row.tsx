"use client";

import { useMemo } from "react";
import { useDiary } from "@/lib/hooks/use-diary";
import type { MediaCard } from "@/types/media";
import { PosterRow } from "./poster-row";

interface FilteredPosterRowProps {
	title: string;
	items: MediaCard[];
	className?: string;
	seeAllHref?: string;
	minItems?: number;
	rdAvailable?: Set<string>;
}

export function FilteredPosterRow({
	title,
	items,
	className,
	seeAllHref,
	minItems = 10,
	rdAvailable,
}: FilteredPosterRowProps) {
	const { entries, loaded } = useDiary();

	const filteredItems = useMemo(() => {
		let result = items;

		// Filter watched titles
		if (loaded && entries.length > 0) {
			const watchedIds = new Set(entries.map((e) => e.titleId));
			result = result.filter((item) => !watchedIds.has(item.id));
		}

		// Filter by RD availability when toggle is active
		if (rdAvailable) {
			result = result.filter((item) => rdAvailable.has(item.id));
		}

		return result;
	}, [items, entries, loaded, rdAvailable]);

	if (filteredItems.length < minItems) return null;

	return (
		<PosterRow title={title} items={filteredItems} className={className} seeAllHref={seeAllHref} />
	);
}
