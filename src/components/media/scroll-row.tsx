"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

import { useHorizontalScroll } from "@/lib/hooks/use-horizontal-scroll";
import { cn } from "@/lib/utils";

interface ScrollRowProps {
	children: ReactNode;
	/** Extra classes for the scroll container (gap, padding, etc.) */
	className?: string;
	/** CSS color for fade gradients — defaults to var(--background) */
	fadeColor?: string;
}

/**
 * Horizontal scroll row with fade-edge gradients and hover-reveal arrow buttons.
 * Wraps only the scrollable div — parent section/header stays outside.
 */
export function ScrollRow({ children, className, fadeColor }: ScrollRowProps) {
	const { scrollRef, canScrollLeft, canScrollRight, scroll } = useHorizontalScroll();
	const color = fadeColor ?? "var(--background)";

	return (
		<div className="group/scroll relative">
			{/* Scrollable content */}
			<div ref={scrollRef} className={cn("scrollbar-hide flex overflow-x-auto", className)}>
				{children}
			</div>

			{/* Left fade + arrow */}
			<div
				className={cn(
					"pointer-events-none absolute inset-y-0 left-0 z-30 w-12 transition-opacity duration-200",
					canScrollLeft ? "opacity-100" : "opacity-0",
				)}
				style={{
					background: `linear-gradient(to right, ${color}, transparent)`,
				}}
			/>
			<button
				type="button"
				aria-label="Scroll left"
				onClick={() => scroll("left")}
				className={cn(
					"absolute top-1/2 left-1 z-30 hidden -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-black/60 p-1.5 text-white/80 backdrop-blur-sm transition-opacity duration-200 hover:bg-black/80 hover:text-white [@media(hover:hover)]:flex",
					canScrollLeft
						? "opacity-0 group-hover/scroll:opacity-100"
						: "pointer-events-none opacity-0",
				)}
			>
				<ChevronLeft className="h-4 w-4" />
			</button>

			{/* Right fade + arrow */}
			<div
				className={cn(
					"pointer-events-none absolute inset-y-0 right-0 z-30 w-12 transition-opacity duration-200",
					canScrollRight ? "opacity-100" : "opacity-0",
				)}
				style={{
					background: `linear-gradient(to left, ${color}, transparent)`,
				}}
			/>
			<button
				type="button"
				aria-label="Scroll right"
				onClick={() => scroll("right")}
				className={cn(
					"absolute top-1/2 right-1 z-30 hidden -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-black/60 p-1.5 text-white/80 backdrop-blur-sm transition-opacity duration-200 hover:bg-black/80 hover:text-white [@media(hover:hover)]:flex",
					canScrollRight
						? "opacity-0 group-hover/scroll:opacity-100"
						: "pointer-events-none opacity-0",
				)}
			>
				<ChevronRight className="h-4 w-4" />
			</button>
		</div>
	);
}
