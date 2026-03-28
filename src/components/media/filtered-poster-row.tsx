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
}

export function FilteredPosterRow({
	title,
	items,
	className,
	seeAllHref,
	minItems = 10,
}: FilteredPosterRowProps) {
	const { entries, loaded } = useDiary();

	const filteredItems = useMemo(() => {
		if (!loaded || entries.length === 0) return items;
		const watchedIds = new Set(entries.map((e) => e.titleId));
		return items.filter((item) => !watchedIds.has(item.id));
	}, [items, entries, loaded]);

	if (filteredItems.length < minItems) return null;

	return (
		<PosterRow title={title} items={filteredItems} className={className} seeAllHref={seeAllHref} />
	);
}
