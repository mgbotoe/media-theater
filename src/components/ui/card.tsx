import { cn } from "@/lib/utils";

/**
 * Editorial card — rule border, panel background, no default shadow.
 * Pass explicit shadow-* classes via `className` when elevation is needed.
 */
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
	return (
		<div
			className={cn("rounded-sm border border-rule bg-panel", className)}
			{...props}
		/>
	);
}
