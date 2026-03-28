"use client";

import { useEffect, useMemo, useState } from "react";
import { RdProvider } from "@/lib/hooks/rd-context";
import { useRdAvailability } from "@/lib/hooks/use-rd-availability";
import type { MediaCard } from "@/types/media";

interface HomeRdWrapperProps {
	items: MediaCard[];
	children: React.ReactNode;
}

/**
 * Thin client wrapper that provides RD availability context to homepage cards.
 * Wraps server-rendered content without affecting SSR — badges hydrate on the client.
 */
export function HomeRdWrapper({ items, children }: HomeRdWrapperProps) {
	const uniqueItems = useMemo(() => {
		const seen = new Set<string>();
		return items.filter((item) => {
			if (seen.has(item.id)) return false;
			seen.add(item.id);
			return true;
		});
	}, [items]);

	const { available } = useRdAvailability(uniqueItems, true);

	return <RdProvider available={available}>{children}</RdProvider>;
}
