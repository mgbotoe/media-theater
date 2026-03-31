"use client";

import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";

interface RdToggleProps {
	enabled: boolean;
	onToggle: () => void;
	loading?: boolean;
}

export function RdToggle({ enabled, onToggle, loading }: RdToggleProps) {
	return (
		<button
			type="button"
			onClick={onToggle}
			className={cn(
				"flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all",
				enabled
					? "bg-accent-teal text-white shadow-md shadow-accent-teal/25"
					: "bg-surface-raised text-text-muted hover:text-text-primary",
			)}
		>
			<Zap className={cn("h-4 w-4", enabled && "fill-current", loading && "animate-pulse")} />
			{loading ? "Checking..." : "Streamable"}
		</button>
	);
}
