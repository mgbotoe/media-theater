"use client";

import { Zap } from "lucide-react";
import { useRdContext } from "@/lib/hooks/rd-context";

interface RdBadgeProps {
	titleId: string;
}

export function RdBadge({ titleId }: RdBadgeProps) {
	const rdAvailable = useRdContext();

	if (rdAvailable.size === 0 || !rdAvailable.has(titleId)) return null;

	return (
		<div className="absolute top-2 left-2 flex h-6 w-6 items-center justify-center rounded-full bg-accent-teal shadow-sm">
			<Zap className="h-3 w-3 fill-white text-white" />
		</div>
	);
}
