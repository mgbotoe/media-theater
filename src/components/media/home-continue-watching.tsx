"use client";

import { useMemo } from "react";
import { AnimateIn } from "@/components/ui/animate-in";
import { useDismissedShows } from "@/lib/hooks/use-dismissed-shows";
import { useContinueWatching } from "@/lib/hooks/use-trakt-progress";
import { ContinueWatchingRow } from "./continue-watching-row";
import { PickBackUpRow } from "./pick-back-up-row";

export function HomeContinueWatching() {
	const { active, dormant, loading } = useContinueWatching();
	const { dismissedIds, dismiss } = useDismissedShows();

	const filteredActive = useMemo(
		() => active.filter((s) => !dismissedIds.has(Number(s.tmdbId))),
		[active, dismissedIds],
	);
	const filteredDormant = useMemo(
		() => dormant.filter((s) => !dismissedIds.has(Number(s.tmdbId))),
		[dormant, dismissedIds],
	);

	if (loading || (filteredActive.length === 0 && filteredDormant.length === 0)) return null;

	return (
		<>
			{filteredActive.length > 0 && (
				<AnimateIn className="mx-auto max-w-[1400px] px-4 pt-8 md:px-12 md:pt-10">
					<ContinueWatchingRow shows={filteredActive} onDismiss={(id) => dismiss(Number(id))} />
				</AnimateIn>
			)}
			{filteredDormant.length > 0 && (
				<AnimateIn className="mx-auto max-w-[1400px] px-4 pt-6 md:px-12 md:pt-8">
					<PickBackUpRow shows={filteredDormant} onDismiss={(id) => dismiss(Number(id))} />
				</AnimateIn>
			)}
		</>
	);
}
