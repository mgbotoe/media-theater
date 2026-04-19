import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: "primary" | "secondary" | "ghost" | "teal" | "purple" | "ghost-danger" | "outline";
	size?: "sm" | "md" | "lg";
}

/**
 * Editorial button primitive — ember brand, 2px corners, rule borders.
 *
 * Variant legacy map (Phase 2 — kept for back-compat during migration):
 * - `teal` → live (signal-teal) semantic: streamable / available
 * - `purple` → migrates to primary ember visually (--accent-purple aliased in Phase 1)
 */
export function Button({ className, variant = "primary", size = "md", ...props }: ButtonProps) {
	return (
		<button
			type="button"
			className={cn(
				"inline-flex items-center justify-center gap-2 rounded-sm border font-medium tracking-[0.02em] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:pointer-events-none disabled:opacity-50",
				variant === "primary" &&
					"border-brand bg-brand text-background hover:brightness-110",
				variant === "secondary" &&
					"border-rule bg-transparent text-ink hover:border-ink-dim hover:bg-panel",
				variant === "ghost" &&
					"border-transparent bg-transparent text-ink-dim hover:border-rule hover:text-ink",
				variant === "teal" &&
					"border-live/40 bg-live/10 text-live hover:border-live hover:bg-live/20",
				variant === "purple" &&
					"border-brand/40 bg-brand/10 text-brand-ink hover:border-brand hover:bg-brand/20",
				variant === "ghost-danger" &&
					"border-rule bg-transparent text-ink-dim hover:border-accent-red/40 hover:text-accent-red",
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
