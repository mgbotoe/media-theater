"use client";

import { AnimateIn } from "@/components/ui/animate-in";
import { useContinueWatching } from "@/lib/hooks/use-trakt-progress";
import { ContinueWatchingRow } from "./continue-watching-row";
import { PickBackUpRow } from "./pick-back-up-row";

export function HomeContinueWatching() {
	const { active, dormant, loading } = useContinueWatching();

	if (loading || (active.length === 0 && dormant.length === 0)) return null;

	return (
		<>
			{active.length > 0 && (
				<AnimateIn className="mx-auto max-w-[1400px] px-4 pt-8 md:px-12 md:pt-10">
					<ContinueWatchingRow shows={active} />
				</AnimateIn>
			)}
			{dormant.length > 0 && (
				<AnimateIn className="mx-auto max-w-[1400px] px-4 pt-6 md:px-12 md:pt-8">
					<PickBackUpRow shows={dormant} />
				</AnimateIn>
			)}
		</>
	);
}
