import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: "primary" | "secondary" | "ghost" | "live" | "danger-ghost" | "purple" | "outline";
	size?: "sm" | "md" | "lg";
}

/**
 * Editorial button primitive — ember brand, 2px corners, rule borders.
 *
 * Canonical variants (tier-0 design system):
 * - `primary`      — bg-brand CTA: strongest intent
 * - `ghost`        — transparent, dim text: low-hierarchy utility
 * - `live`         — teal border/text via --live token: actions on actively-available content
 *                    (Sync, Refresh). Teal is load-bearing here — --live IS the streamable signal;
 *                    folding into ghost would destroy the available-NOW semantic. See canonical-spec.md §1.
 * - `danger-ghost` — transparent with accent-red hover: destructive actions (Disconnect, Logout).
 *                    Earns a named variant because two distinct scary-action sites exist; copy alone
 *                    is insufficient for a red-hover affordance.
 *
 * Non-canonical (kept for back-compat, flag for future removal):
 * - `secondary`, `outline` — visually similar to ghost; consolidate when callers are migrated
 * - `purple`               — zero call sites; remove when confirmed safe
 */
export function Button({ className, variant = "primary", size = "md", ...props }: ButtonProps) {
	return (
		<button
			type="button"
			className={cn(
				"inline-flex items-center justify-center gap-2 rounded-sm border font-medium tracking-[0.02em] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:pointer-events-none disabled:opacity-50",
				variant === "primary" && "border-brand bg-brand text-background hover:brightness-110",
				variant === "secondary" &&
					"border-rule bg-transparent text-ink hover:border-ink-dim hover:bg-panel",
				variant === "ghost" &&
					"border-transparent bg-transparent text-ink-dim hover:border-rule hover:text-ink",
				variant === "live" &&
					"border-live/40 bg-live/10 text-live hover:border-live hover:bg-live/20",
				variant === "danger-ghost" &&
					"border-rule bg-transparent text-ink-dim hover:border-accent-red/40 hover:text-accent-red",
				variant === "purple" &&
					"border-brand/40 bg-brand/10 text-brand-ink hover:border-brand hover:bg-brand/20",
				variant === "outline" &&
					"border-rule bg-transparent text-ink hover:border-ink-dim hover:bg-panel",
				size === "sm" && "h-8 px-3 text-[12px]",
				size === "md" && "h-10 px-5 text-[13px]",
				size === "lg" && "h-12 px-7 text-sm",
				className,
			)}
			{...props}
		/>
	);
}
