import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
	/**
	 * - `default` — neutral ink pill
	 * - `accent` — brand ember (legacy name kept; was purple)
	 * - `live` — signal-teal, for streamable / RD-available
	 * - `mono` — mono typography, ink-dim (eyebrow-style inline tag)
	 * - `outline` — rule-bordered, transparent
	 */
	variant?: "default" | "accent" | "live" | "mono" | "outline";
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
	return (
		<span
			className={cn(
				"inline-flex items-center rounded-sm px-2 py-0.5 text-[11px] font-medium",
				variant === "default" && "bg-panel text-ink-dim",
				variant === "accent" && "bg-brand/10 text-brand-ink",
				variant === "live" && "bg-live/10 text-live",
				variant === "mono" &&
					"px-2 py-1 font-mono text-[10px] tracking-[0.14em] text-ink-faint uppercase",
				variant === "outline" && "border border-rule text-ink-dim",
				className,
			)}
			{...props}
		/>
	);
}
