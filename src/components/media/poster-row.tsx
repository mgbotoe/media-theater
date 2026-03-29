"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useHorizontalScroll } from "@/lib/hooks/use-horizontal-scroll";
import { cn } from "@/lib/utils";
import type { MediaCard } from "@/types/media";
import { PosterCard } from "./poster-card";

interface PosterRowProps {
	title: string;
	items: MediaCard[];
	className?: string;
	seeAllHref?: string;
}

export function PosterRow({ title, items, className, seeAllHref }: PosterRowProps) {
	const { scrollRef, canScrollLeft, canScrollRight, scroll } = useHorizontalScroll();

	if (items.length === 0) return null;

	return (
		<section className={cn("relative", className)}>
			<div className="mb-3 flex items-center justify-between px-4 md:px-0">
				<h2 className="font-heading text-xl font-bold text-text-primary">{title}</h2>
				{seeAllHref && (
					<Link
						href={seeAllHref}
						className="text-sm font-medium text-text-muted transition-colors hover:text-accent-red"
					>
						See All
					</Link>
				)}
			</div>

			<div className="group relative">
				{canScrollLeft && (
					<button
						type="button"
						onClick={() => scroll("left")}
						className="absolute left-0 top-0 z-10 hidden h-full w-10 items-center justify-center bg-gradient-to-r from-background/80 to-transparent opacity-0 transition-opacity group-hover:opacity-100 md:flex"
						aria-label="Scroll left"
					>
						<ChevronLeft className="h-6 w-6 text-text-primary" />
					</button>
				)}

				<div
					ref={scrollRef}
					className="poster-animate scrollbar-hide flex gap-3 overflow-x-auto scroll-smooth px-4 pb-2 md:px-0"
					style={{ scrollSnapType: "x mandatory" }}
				>
					{items.map((item, i) => (
						<div
							key={item.id || `poster-${i}`}
							className="w-[140px] flex-shrink-0 sm:w-[160px] md:w-[180px] lg:w-[200px]"
							style={{ scrollSnapAlign: "start" }}
						>
							<PosterCard media={item} priority={i < 5} />
						</div>
					))}
				</div>

				{canScrollRight && (
					<button
						type="button"
						onClick={() => scroll("right")}
						className="absolute right-0 top-0 z-10 hidden h-full w-10 items-center justify-center bg-gradient-to-l from-background/80 to-transparent opacity-0 transition-opacity group-hover:opacity-100 md:flex"
						aria-label="Scroll right"
					>
						<ChevronRight className="h-6 w-6 text-text-primary" />
					</button>
				)}
			</div>
		</section>
	);
}
