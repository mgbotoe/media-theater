import { cn } from "@/lib/utils";

interface EyebrowProps extends React.HTMLAttributes<HTMLSpanElement> {
	/** Small brand-tinted index prefix like "01 /" before the label */
	num?: string | number;
	/** A small "●" mark prefix in brand ember */
	mark?: boolean;
	size?: "sm" | "md";
}

/**
 * Mono-typeset eyebrow label. The prototype's signature inline marker —
 * uppercase, wide tracking, ink-dim by default.
 * Usage:
 *   <Eyebrow num="01 / 04">After-program · 12 picks</Eyebrow>
 *   <Eyebrow mark>Tonight's recommendation</Eyebrow>
 */
export function Eyebrow({
	className,
	children,
	num,
	mark,
	size = "md",
	...props
}: EyebrowProps) {
	return (
		<span
			className={cn(
				"inline-flex items-center gap-2.5 font-mono uppercase text-ink-dim",
				size === "sm" && "text-[10px] tracking-[0.18em]",
				size === "md" && "text-[11px] tracking-[0.2em]",
				className,
			)}
			{...props}
		>
			{mark && <span className="text-brand">●</span>}
			{num !== undefined && <span className="text-brand-ink">{num}</span>}
			{children}
		</span>
	);
}
