"use client";

import { Zap } from "lucide-react";
import { useRdContext } from "@/lib/hooks/rd-context";

interface RdBadgeProps {
	titleId: string;
}

export function RdBadge({ titleId }: RdBadgeProps) {
	const rdAvailable = useRdContext();

	if (!rdAvailable.has(titleId)) return null;

	return (
		<div className="absolute top-2 left-2 flex h-6 w-6 items-center justify-center rounded-full bg-live">
			<Zap className="h-3.5 w-3.5 fill-current text-white" />
		</div>
	);
}

/** Inline RD badge for use in hero/text layouts (not absolutely positioned) */
export function HeroRdBadge({ titleId }: RdBadgeProps) {
	const rdAvailable = useRdContext();

	if (!rdAvailable.has(titleId)) return null;

	return (
		<span className="inline-flex items-center gap-1 rounded-[2px] border border-live/20 bg-live/10 px-2.5 py-1 text-[11px] font-medium text-live">
			<Zap className="h-3 w-3 fill-current" />
			Streamable
		</span>
	);
}
